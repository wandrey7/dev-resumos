import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Perfil, Prisma } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtAuthGuard, PerfisGuard } from '../auth/auth.guards';
import { PrismaService } from '../prisma/prisma.service';
import { CategoriasController } from './categorias.controller';
import { CategoriasService } from './categorias.service';
import { gerarSlug } from './slug';

interface CategoriaFake {
  id: string;
  nome: string;
  slug: string;
  descricao: string;
  icone: string | null;
  ordem: number;
  createdAt: Date;
  updatedAt: Date;
}

interface UsuarioFake {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
  senhaHash: string;
  criadoEm: Date;
}

/** Prisma em memória, só com o que o módulo de categorias usa. */
function criarPrismaFake() {
  const categorias: CategoriaFake[] = [];
  const tecnologias: { id: string; categoriaId: string }[] = [];
  const usuarios: UsuarioFake[] = [];
  let sequencia = 0;

  const naoEncontrado = () =>
    new Prisma.PrismaClientKnownRequestError('não encontrado', {
      code: 'P2025',
      clientVersion: 'teste',
    });

  const fake = {
    categorias,
    tecnologias,
    usuarios,
    usuario: {
      findUnique: ({ where }: { where: { id: string } }) =>
        Promise.resolve(usuarios.find((u) => u.id === where.id) ?? null),
    },
    categoria: {
      findMany: () =>
        Promise.resolve(
          [...categorias].sort(
            (a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome),
          ),
        ),
      findUnique: ({ where }: { where: { id?: string; slug?: string } }) =>
        Promise.resolve(
          categorias.find((c) =>
            where.id !== undefined ? c.id === where.id : c.slug === where.slug,
          ) ?? null,
        ),
      findFirst: ({
        where,
      }: {
        where: {
          OR: { nome?: { equals: string }; slug?: string }[];
          NOT?: { id: string };
        };
      }) =>
        Promise.resolve(
          categorias.find(
            (c) =>
              c.id !== where.NOT?.id &&
              where.OR.some((condicao) =>
                condicao.nome
                  ? c.nome.toLowerCase() === condicao.nome.equals.toLowerCase()
                  : c.slug === condicao.slug,
              ),
          ) ?? null,
        ),
      aggregate: () =>
        Promise.resolve({
          _max: {
            ordem: categorias.length
              ? Math.max(...categorias.map((c) => c.ordem))
              : null,
          },
        }),
      create: ({ data }: { data: Partial<CategoriaFake> }) => {
        const nova = {
          id: `cat-${++sequencia}`,
          icone: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        } as CategoriaFake;
        categorias.push(nova);
        return Promise.resolve(nova);
      },
      update: ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<CategoriaFake>;
      }) => {
        const alvo = categorias.find((c) => c.id === where.id);
        if (!alvo) return Promise.reject(naoEncontrado());
        Object.assign(alvo, data, { updatedAt: new Date() });
        return Promise.resolve(alvo);
      },
      delete: ({ where }: { where: { id: string } }) => {
        const indice = categorias.findIndex((c) => c.id === where.id);
        if (indice < 0) return Promise.reject(naoEncontrado());
        return Promise.resolve(categorias.splice(indice, 1)[0]);
      },
    },
    tecnologia: {
      count: ({ where }: { where: { categoriaId: string } }) =>
        Promise.resolve(
          tecnologias.filter((t) => t.categoriaId === where.categoriaId).length,
        ),
    },
  };
  return fake;
}

interface ErroApi {
  message: string | string[];
  campo?: string;
}

/** `res.body` é `any` no supertest; aqui ele ganha um tipo explícito. */
const corpo = <T = ErroApi>(res: { body: unknown }): T => res.body as T;

describe('Categorias (HTTP)', () => {
  let app: INestApplication<App>;
  let prisma: ReturnType<typeof criarPrismaFake>;
  let tokenAdmin: string;
  let tokenUsuario: string;

  beforeEach(async () => {
    prisma = criarPrismaFake();
    const agora = new Date();
    prisma.usuarios.push(
      {
        id: 'u-admin',
        nome: 'Admin',
        email: 'admin@teste.dev',
        perfil: Perfil.admin,
        senhaHash: 'x',
        criadoEm: agora,
      },
      {
        id: 'u-comum',
        nome: 'Comum',
        email: 'comum@teste.dev',
        perfil: Perfil.usuario,
        senhaHash: 'x',
        criadoEm: agora,
      },
    );

    const modulo = await Test.createTestingModule({
      // Guards reais; só o JwtModule é montado aqui porque o AuthModule
      // depende do @nestjs/config (ESM), que o Jest CJS do projeto não carrega.
      imports: [
        JwtModule.register({
          secret: 'segredo-de-teste',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [CategoriasController],
      providers: [
        CategoriasService,
        JwtAuthGuard,
        PerfisGuard,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    app = modulo.createNestApplication<INestApplication<App>>();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    const jwt = modulo.get(JwtService);
    tokenAdmin = await jwt.signAsync({ sub: 'u-admin' });
    tokenUsuario = await jwt.signAsync({ sub: 'u-comum' });
  });

  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  async function criarComoAdmin(corpo: Record<string, unknown>) {
    return http()
      .post('/api/categorias')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send(corpo);
  }

  describe('autorização', () => {
    it('leitura é pública', async () => {
      await http().get('/api/categorias').expect(200, []);
    });

    it.each([
      ['post', '/api/categorias'],
      ['patch', '/api/categorias/qualquer'],
      ['delete', '/api/categorias/qualquer'],
    ] as const)('%s %s sem token retorna 401', async (metodo, url) => {
      await http()[metodo](url).send({ nome: 'X' }).expect(401);
    });

    it('token inválido retorna 401', async () => {
      await http()
        .post('/api/categorias')
        .set('Authorization', 'Bearer lixo')
        .send({ nome: 'X' })
        .expect(401);
    });

    it.each([
      ['post', '/api/categorias'],
      ['patch', '/api/categorias/qualquer'],
      ['delete', '/api/categorias/qualquer'],
    ] as const)('%s %s como usuário comum retorna 403', async (metodo, url) => {
      await http()
        [metodo](url)
        .set('Authorization', `Bearer ${tokenUsuario}`)
        .send({ nome: 'X' })
        .expect(403);
      expect(prisma.categorias).toHaveLength(0);
    });
  });

  describe('criar', () => {
    it('cria com slug gerado, descrição e ordem padrão', async () => {
      const res = await criarComoAdmin({
        nome: '  Banco de Dados ',
        descricao: 'SQL e NoSQL',
      });

      expect(res.status).toBe(201);
      expect(corpo<CategoriaFake>(res)).toMatchObject({
        nome: 'Banco de Dados',
        slug: 'banco-de-dados',
        descricao: 'SQL e NoSQL',
        ordem: 1,
      });

      const segunda = await criarComoAdmin({ nome: 'Web' });
      expect(corpo<CategoriaFake>(segunda).ordem).toBe(2);
      expect(corpo<CategoriaFake>(segunda).descricao).toBe('');
    });

    it.each([
      [{}, 'obrigatório'],
      [{ nome: '   ' }, 'obrigatório'],
      [{ nome: 'ok', ordem: -1 }, 'negativa'],
      [{ nome: 'ok', ordem: 1.5 }, 'inteiro'],
    ])('rejeita corpo inválido %j com 400', async (envio, trecho) => {
      const res = await criarComoAdmin(envio);
      expect(res.status).toBe(400);
      expect(JSON.stringify(corpo(res).message)).toContain(trecho);
    });

    it('rejeita nome sem letras/números (slug vazio) com 400', async () => {
      const res = await criarComoAdmin({ nome: '###' });
      expect(res.status).toBe(400);
      expect(corpo(res).campo).toBe('nome');
    });

    it('rejeita nome duplicado (ignorando caixa) com 409', async () => {
      await criarComoAdmin({ nome: 'Linguagens' }).then((r) =>
        expect(r.status).toBe(201),
      );
      const res = await criarComoAdmin({ nome: 'linguagens' });
      expect(res.status).toBe(409);
      expect(corpo<CategoriaFake>(res)).toMatchObject({ campo: 'nome' });
      expect(prisma.categorias).toHaveLength(1);
    });

    it('rejeita nomes diferentes que geram o mesmo slug com 409', async () => {
      await criarComoAdmin({ nome: 'Front-end' });
      const res = await criarComoAdmin({ nome: 'Front end' });
      expect(res.status).toBe(409);
    });
  });

  describe('consultar', () => {
    it('lista ordenada, busca por id e por slug', async () => {
      await criarComoAdmin({ nome: 'Web', ordem: 2 });
      const linguagens = corpo<CategoriaFake>(
        await criarComoAdmin({ nome: 'Linguagens', ordem: 1 }),
      );

      const lista = await http().get('/api/categorias').expect(200);
      expect(corpo<CategoriaFake[]>(lista).map((c) => c.slug)).toEqual([
        'linguagens',
        'web',
      ]);

      const porId = await http().get(`/api/categorias/${linguagens.id}`);
      expect(porId.status).toBe(200);
      expect(corpo<CategoriaFake>(porId).nome).toBe('Linguagens');

      const porSlug = await http().get('/api/categorias/slug/linguagens');
      expect(porSlug.status).toBe(200);
      expect(corpo<CategoriaFake>(porSlug).id).toBe(linguagens.id);
    });

    it('retorna 404 para id e slug inexistentes', async () => {
      await http().get('/api/categorias/nao-existe').expect(404);
      await http().get('/api/categorias/slug/nao-existe').expect(404);
    });
  });

  describe('atualizar', () => {
    it('altera campos e mantém o slug consistente com o nome', async () => {
      const { id } = corpo<CategoriaFake>(
        await criarComoAdmin({ nome: 'Web' }),
      );

      const res = await http()
        .patch(`/api/categorias/${id}`)
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ nome: 'Desenvolvimento Web', descricao: 'Nova', ordem: 9 });

      expect(res.status).toBe(200);
      expect(corpo<CategoriaFake>(res)).toMatchObject({
        nome: 'Desenvolvimento Web',
        slug: 'desenvolvimento-web',
        descricao: 'Nova',
        ordem: 9,
      });
    });

    it('não troca o slug quando o nome não muda', async () => {
      const { id } = corpo<CategoriaFake>(
        await criarComoAdmin({ nome: 'Web' }),
      );
      const res = await http()
        .patch(`/api/categorias/${id}`)
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ nome: 'Web', descricao: 'Só a descrição' });
      expect(res.status).toBe(200);
      expect(corpo<CategoriaFake>(res).slug).toBe('web');
    });

    it('permite renomear só a caixa do próprio nome', async () => {
      const { id } = corpo<CategoriaFake>(
        await criarComoAdmin({ nome: 'web' }),
      );
      const res = await http()
        .patch(`/api/categorias/${id}`)
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ nome: 'WEB' });
      expect(res.status).toBe(200);
      expect(corpo<CategoriaFake>(res).nome).toBe('WEB');
    });

    it('retorna 409 ao usar o nome de outra categoria', async () => {
      await criarComoAdmin({ nome: 'Web' });
      const { id } = corpo<CategoriaFake>(
        await criarComoAdmin({ nome: 'Ferramentas' }),
      );
      const res = await http()
        .patch(`/api/categorias/${id}`)
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ nome: 'web' });
      expect(res.status).toBe(409);
      expect(corpo(res).campo).toBe('nome');
    });

    it('retorna 404 para id inexistente e 400 para nome vazio', async () => {
      await http()
        .patch('/api/categorias/nao-existe')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ descricao: 'x' })
        .expect(404);

      const { id } = corpo<CategoriaFake>(
        await criarComoAdmin({ nome: 'Web' }),
      );
      await http()
        .patch(`/api/categorias/${id}`)
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ nome: '  ' })
        .expect(400);
    });
  });

  describe('excluir', () => {
    it('exclui categoria sem tecnologias', async () => {
      const { id } = corpo<CategoriaFake>(
        await criarComoAdmin({ nome: 'Web' }),
      );
      const res = await http()
        .delete(`/api/categorias/${id}`)
        .set('Authorization', `Bearer ${tokenAdmin}`);
      expect(res.status).toBe(200);
      expect(corpo<{ mensagem: string }>(res).mensagem).toContain('excluída');
      expect(prisma.categorias).toHaveLength(0);
    });

    it('bloqueia exclusão com tecnologias vinculadas (409 e mensagem clara)', async () => {
      const { id } = corpo<CategoriaFake>(
        await criarComoAdmin({ nome: 'Linguagens' }),
      );
      prisma.tecnologias.push(
        { id: 't1', categoriaId: id },
        { id: 't2', categoriaId: id },
      );

      const res = await http()
        .delete(`/api/categorias/${id}`)
        .set('Authorization', `Bearer ${tokenAdmin}`);

      expect(res.status).toBe(409);
      expect(corpo(res).message).toContain('"Linguagens"');
      expect(corpo(res).message).toContain('2 tecnologia(s) vinculada(s)');
      expect(prisma.categorias).toHaveLength(1);
    });

    it('retorna 404 para id inexistente', async () => {
      await http()
        .delete('/api/categorias/nao-existe')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .expect(404);
    });
  });
});

describe('gerarSlug', () => {
  it.each([
    ['Banco de Dados', 'banco-de-dados'],
    ['  Ação & Reação!  ', 'acao-reacao'],
    ['C++', 'c'],
    ['DevOps/Cloud', 'devops-cloud'],
    ['###', ''],
  ])('%s -> %s', (entrada, esperado) => {
    expect(gerarSlug(entrada)).toBe(esperado);
  });
});
