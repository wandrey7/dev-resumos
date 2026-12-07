import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Perfil } from '@prisma/client';
import request from 'supertest';
import { JwtAuthGuard, PerfisGuard } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';
import { ConteudosController } from './conteudos.controller';
import { ConteudosService } from './conteudos.service';

const CONTEUDO = {
  id: 'content-real-id',
  tecnologiaId: 'technology-real-id',
  titulo: 'Conteúdo',
  slug: 'conteudo',
  texto: 'Texto',
  ordem: 0,
};

const OPERACOES_ESCRITA = [
  {
    method: 'post',
    path: '/api/conteudos',
    body: {
      tecnologiaId: 'technology-real-id',
      titulo: 'Conteúdo',
      texto: 'Texto',
    },
  },
  {
    method: 'patch',
    path: '/api/conteudos/content-real-id',
    body: { titulo: 'Atualizado' },
  },
  { method: 'delete', path: '/api/conteudos/content-real-id' },
] as const;

describe('ConteudosController', () => {
  let app: INestApplication;
  let service: {
    listar: jest.Mock;
    buscarPorId: jest.Mock;
    criar: jest.Mock;
    atualizar: jest.Mock;
    excluir: jest.Mock;
  };
  let prisma: { usuario: { findUnique: jest.Mock } };

  beforeEach(async () => {
    service = {
      listar: jest.fn().mockResolvedValue([CONTEUDO]),
      buscarPorId: jest.fn().mockResolvedValue(CONTEUDO),
      criar: jest.fn().mockResolvedValue(CONTEUDO),
      atualizar: jest.fn().mockResolvedValue(CONTEUDO),
      excluir: jest.fn().mockResolvedValue({ mensagem: 'Conteúdo excluído.' }),
    };
    prisma = {
      usuario: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-1',
          nome: 'Admin',
          email: 'admin@example.test',
          perfil: Perfil.admin,
          senhaHash: 'not-returned',
          criadoEm: new Date('2026-01-01T00:00:00.000Z'),
        }),
      },
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [ConteudosController],
      providers: [
        { provide: ConteudosService, useValue: service },
        JwtAuthGuard,
        PerfisGuard,
        {
          provide: JwtService,
          useValue: {
            verifyAsync: jest.fn().mockResolvedValue({ sub: 'user-1' }),
          },
        },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });

  afterEach(async () => app.close());

  it('keeps content listing and detail public', async () => {
    await request(app.getHttpServer())
      .get('/api/conteudos')
      .expect(200, [CONTEUDO]);
    await request(app.getHttpServer())
      .get('/api/conteudos/content-real-id')
      .expect(200, CONTEUDO);
    expect(prisma.usuario.findUnique).not.toHaveBeenCalled();
  });

  it.each(OPERACOES_ESCRITA)(
    'requires authentication for $method',
    async (operation) => {
      const req = request(app.getHttpServer())[operation.method](
        operation.path,
      );
      if ('body' in operation) req.send(operation.body);
      await req.expect(401);
    },
  );

  it.each(OPERACOES_ESCRITA)(
    'requires administrator for $method',
    async (operation) => {
      prisma.usuario.findUnique.mockResolvedValue({
        id: 'user-1',
        nome: 'User',
        email: 'user@example.test',
        perfil: Perfil.usuario,
        senhaHash: 'not-returned',
        criadoEm: new Date('2026-01-01T00:00:00.000Z'),
      });
      const req = request(app.getHttpServer())
        [operation.method](operation.path)
        .set('Authorization', 'Bearer valid-token');
      if ('body' in operation) req.send(operation.body);
      await req.expect(403);
    },
  );

  it.each(OPERACOES_ESCRITA)(
    'allows administrators to use $method',
    async (operation) => {
      const req = request(app.getHttpServer())
        [operation.method](operation.path)
        .set('Authorization', 'Bearer valid-token');
      if ('body' in operation) req.send(operation.body);
      await req.expect(operation.method === 'post' ? 201 : 200);
    },
  );

  it('validates required fields and non-negative order before calling the service', async () => {
    await request(app.getHttpServer())
      .post('/api/conteudos')
      .set('Authorization', 'Bearer valid-token')
      .send({ tecnologiaId: ' ', titulo: '  ', texto: ' ', ordem: -1 })
      .expect(400);
    expect(service.criar).not.toHaveBeenCalled();
  });
});
