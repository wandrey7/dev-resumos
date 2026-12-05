import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { Perfil } from '@prisma/client';
import request from 'supertest';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, PerfisGuard } from '../auth/auth.guards';
import { TecnologiasController } from './tecnologias.controller';
import { TecnologiasService } from './tecnologias.service';

const TECNOLOGIA = {
  id: 'tec-typescript',
  nome: 'TypeScript',
  slug: 'typescript',
  descricao: 'JavaScript com tipos.',
  resumo: null,
  versao: null,
  icone: null,
  popular: true,
  recente: false,
  categoriaId: 'cat-1',
  categoria: {
    id: 'cat-1',
    nome: 'Linguagens',
    slug: 'linguagens',
    descricao: 'Linguagens de programação.',
    icone: null,
    ordem: 1,
  },
  conteudos: [],
};

const DADOS_NOVA_TECNOLOGIA = {
  nome: 'TypeScript',
  descricao: 'JavaScript com tipos.',
  categoriaId: 'cat-1',
};

const OPERACOES_ESCRITA = [
  {
    method: 'post',
    path: '/api/tecnologias',
    body: DADOS_NOVA_TECNOLOGIA,
  },
  {
    method: 'patch',
    path: '/api/tecnologias/tec-typescript',
    body: { nome: 'TypeScript 6' },
  },
  {
    method: 'delete',
    path: '/api/tecnologias/tec-typescript',
  },
] as const;

describe('TecnologiasController', () => {
  let app: INestApplication;
  let prisma: {
    categoria: { findUnique: jest.Mock };
    tecnologia: {
      create: jest.Mock;
      delete: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    usuario: { findUnique: jest.Mock };
  };
  let jwt: { verifyAsync: jest.Mock };

  beforeEach(async () => {
    prisma = {
      categoria: { findUnique: jest.fn().mockResolvedValue({ id: 'cat-1' }) },
      tecnologia: {
        create: jest.fn().mockResolvedValue(TECNOLOGIA),
        delete: jest.fn().mockResolvedValue(TECNOLOGIA),
        findMany: jest.fn().mockResolvedValue([TECNOLOGIA]),
        findUnique: jest.fn().mockResolvedValue(TECNOLOGIA),
        update: jest.fn().mockResolvedValue(TECNOLOGIA),
      },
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
    jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: 'user-1' }) };

    const moduleRef = await Test.createTestingModule({
      controllers: [TecnologiasController],
      providers: [
        TecnologiasService,
        JwtAuthGuard,
        PerfisGuard,
        { provide: JwtService, useValue: jwt },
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

  afterEach(async () => {
    await app.close();
  });

  it('keeps technology listing public', async () => {
    await request(app.getHttpServer())
      .get('/api/tecnologias')
      .expect(200)
      .expect([TECNOLOGIA]);

    expect(prisma.usuario.findUnique).not.toHaveBeenCalled();
  });

  it.each(OPERACOES_ESCRITA)(
    'rejects unauthenticated $method requests',
    async ({ method, path, body }) => {
      const req = request(app.getHttpServer())[method](path);
      if (body) req.send(body);
      await req.expect(401);
    },
  );

  it.each(OPERACOES_ESCRITA)(
    'rejects regular users from $method',
    async ({ method, path, body }) => {
      prisma.usuario.findUnique.mockResolvedValue({
        id: 'user-1',
        nome: 'Usuário',
        email: 'user@example.test',
        perfil: Perfil.usuario,
        senhaHash: 'not-returned',
        criadoEm: new Date('2026-01-01T00:00:00.000Z'),
      });

      const req = request(app.getHttpServer())
        [method](path)
        .set('Authorization', 'Bearer valid-token');
      if (body) req.send(body);
      await req.expect(403);
    },
  );

  it.each(OPERACOES_ESCRITA)(
    'allows administrators to use $method',
    async ({ method, path, body }) => {
      const req = request(app.getHttpServer())
        [method](path)
        .set('Authorization', 'Bearer valid-token');
      if (body) req.send(body);
      await req.expect(method === 'post' ? 201 : 200);
    },
  );

  it('rejects empty required fields before calling the service', async () => {
    await request(app.getHttpServer())
      .post('/api/tecnologias')
      .set('Authorization', 'Bearer valid-token')
      .send({ nome: '  ', descricao: '', categoriaId: '' })
      .expect(400);

    expect(prisma.tecnologia.create).not.toHaveBeenCalled();
  });

  it.each([
    {
      method: 'post',
      path: '/api/tecnologias',
      body: { ...DADOS_NOVA_TECNOLOGIA, categoriaId: null },
    },
    {
      method: 'patch',
      path: '/api/tecnologias/tec-typescript',
      body: { categoriaId: null, popular: null },
    },
  ] as const)(
    'rejects null values for required/non-null fields on $method',
    async ({ method, path, body }) => {
      const req = request(app.getHttpServer())
        [method](path)
        .set('Authorization', 'Bearer valid-token')
        .send(body);
      await req.expect(400);

      expect(prisma.tecnologia.create).not.toHaveBeenCalled();
      expect(prisma.tecnologia.update).not.toHaveBeenCalled();
    },
  );
});
