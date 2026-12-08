import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Perfil } from '@prisma/client';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import type { Response as SupertestResponse } from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../prisma/prisma.service';
import { AuthController } from './auth.controller';
import { JwtAuthGuard, PerfisGuard } from './auth.guards';
import { AuthService } from './auth.service';

interface UsuarioFake {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
  senhaHash: string;
  tokenVersion: number;
  criadoEm: Date;
}

function criarPrismaFake(usuarios: UsuarioFake[]) {
  return {
    usuarios,
    usuario: {
      findUnique: ({ where }: { where: { id?: string; email?: string } }) =>
        Promise.resolve(
          usuarios.find(
            (usuario) =>
              usuario.id === where.id || usuario.email === where.email,
          ) ?? null,
        ),
      update: ({
        where,
        data,
      }: {
        where: { id: string };
        data: { tokenVersion: { increment: number } };
      }) => {
        const usuario = usuarios.find((item) => item.id === where.id);
        if (!usuario) throw new Error('usuário inexistente');
        usuario.tokenVersion += data.tokenVersion.increment;
        return Promise.resolve(usuario);
      },
    },
  };
}

describe('Auth (logout invalida o token)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  const usuarios: UsuarioFake[] = [];

  beforeEach(async () => {
    usuarios.length = 0;
    usuarios.push({
      id: 'usr-1',
      nome: 'Ana Souza',
      email: 'ana@exemplo.com',
      perfil: Perfil.admin,
      senhaHash: await bcrypt.hash('senha-segura', 4),
      tokenVersion: 0,
      criadoEm: new Date('2026-01-01T00:00:00.000Z'),
    });

    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'segredo-de-teste',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [AuthController],
      providers: [
        AuthService,
        JwtAuthGuard,
        PerfisGuard,
        { provide: PrismaService, useValue: criarPrismaFake(usuarios) },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
    jwt = moduleRef.get(JwtService);
  });

  afterEach(async () => {
    await app.close();
  });

  const entrar = async (): Promise<string> => {
    const resposta = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'ana@exemplo.com', senha: 'senha-segura' })
      .expect(201);
    return (resposta.body as { access_token: string }).access_token;
  };

  const cookiesDaResposta = (resposta: SupertestResponse): string[] =>
    (resposta.headers['set-cookie'] as unknown as string[]) ?? [];

  const cookieSessao = (resposta: SupertestResponse): string => {
    const cookie = cookiesDaResposta(resposta).find((item) =>
      item.startsWith('devresumos_sessao='),
    );
    if (!cookie) throw new Error('cookie de sessão ausente');
    return cookie.split(';')[0];
  };

  const perfil = (token: string) =>
    request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);

  it('aceita o token emitido no login', async () => {
    const token = await entrar();
    const resposta = await perfil(token).expect(200);
    const corpo = resposta.body as { email: string; tokenVersion?: number };
    expect(corpo.email).toBe('ana@exemplo.com');
    expect(corpo.tokenVersion).toBeUndefined();
  });

  it('rejeita o token antigo depois do logout e aceita um novo login', async () => {
    const token = await entrar();
    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    await perfil(token).expect(401);

    const novoToken = await entrar();
    await perfil(novoToken).expect(200);
  });

  it('aceita tokens antigos (sem versão) enquanto não houve logout', async () => {
    const tokenSemVersao = await jwt.signAsync({ sub: 'usr-1' });
    await perfil(tokenSemVersao).expect(200);
  });

  it('login grava o token em cookie httpOnly e a sessão funciona pelo cookie', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'ana@exemplo.com', senha: 'senha-segura' })
      .expect(201);

    const cookie = cookiesDaResposta(login).find((item) =>
      item.startsWith('devresumos_sessao='),
    );
    expect(cookie).toBeDefined();
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Max-Age=28800'); // 8h padrão de JWT_EXPIRES_IN

    const resposta = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', cookieSessao(login))
      .expect(200);
    expect((resposta.body as { email: string }).email).toBe('ana@exemplo.com');
  });

  it('logout apaga o cookie e invalida a sessão usada por ele', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'ana@exemplo.com', senha: 'senha-segura' })
      .expect(201);
    const cookie = cookieSessao(login);

    const saida = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Cookie', cookie)
      .expect(201);
    expect(cookiesDaResposta(saida).join(';')).toContain('devresumos_sessao=;');

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', cookie)
      .expect(401);
  });
});
