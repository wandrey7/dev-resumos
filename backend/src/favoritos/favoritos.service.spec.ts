import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FavoritosService } from './favoritos.service';

const FAVORITO = {
  id: 'favorito-1',
  usuarioId: 'usuario-1',
  conteudoId: 'conteudo-1',
  criadoEm: new Date('2026-01-01T00:00:00.000Z'),
  conteudo: {
    id: 'conteudo-1',
    tecnologiaId: 'tec-1',
    titulo: 'ArrayList',
    slug: 'arraylist',
    texto: 'Lista dinâmica.',
    ordem: 0,
    tecnologia: {
      id: 'tec-1',
      nome: 'Java',
      slug: 'java',
      descricao: 'Linguagem orientada a objetos.',
    },
  },
};

describe('FavoritosService', () => {
  let prisma: {
    conteudo: { findUnique: jest.Mock };
    favorito: {
      deleteMany: jest.Mock;
      findMany: jest.Mock;
      upsert: jest.Mock;
    };
  };
  let service: FavoritosService;

  beforeEach(() => {
    prisma = {
      conteudo: {
        findUnique: jest.fn().mockResolvedValue({ id: 'conteudo-1' }),
      },
      favorito: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        findMany: jest.fn().mockResolvedValue([FAVORITO]),
        upsert: jest.fn().mockResolvedValue(FAVORITO),
      },
    };
    service = new FavoritosService(prisma as unknown as PrismaService);
  });

  it('favorita um conteúdo existente criando o registro', async () => {
    await expect(service.favoritar('usuario-1', 'conteudo-1')).resolves.toEqual(
      FAVORITO,
    );

    expect(prisma.favorito.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          usuarioId_conteudoId: {
            usuarioId: 'usuario-1',
            conteudoId: 'conteudo-1',
          },
        },
        create: { usuarioId: 'usuario-1', conteudoId: 'conteudo-1' },
        update: {},
      }),
    );
  });

  it('não duplica ao favoritar o mesmo conteúdo de novo', async () => {
    await service.favoritar('usuario-1', 'conteudo-1');
    await expect(service.favoritar('usuario-1', 'conteudo-1')).resolves.toEqual(
      FAVORITO,
    );

    // O upsert é idempotente: a segunda chamada cai no update vazio,
    // sem tentar um novo registro nem estourar a chave única.
    expect(prisma.favorito.upsert).toHaveBeenCalledTimes(2);
    expect(prisma.favorito.upsert).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          usuarioId_conteudoId: {
            usuarioId: 'usuario-1',
            conteudoId: 'conteudo-1',
          },
        },
        update: {},
      }),
    );
  });

  it('remover apaga o favorito do usuário e do conteúdo informados', async () => {
    await expect(service.remover('usuario-1', 'conteudo-1')).resolves.toEqual({
      mensagem: 'Conteúdo removido dos favoritos.',
    });

    expect(prisma.favorito.deleteMany).toHaveBeenCalledWith({
      where: { usuarioId: 'usuario-1', conteudoId: 'conteudo-1' },
    });
  });

  it('lista somente os favoritos do próprio usuário, com conteúdo e tecnologia', async () => {
    await expect(service.listar('usuario-1')).resolves.toEqual([FAVORITO]);

    expect(prisma.favorito.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { usuarioId: 'usuario-1' },
        include: {
          conteudo: {
            include: {
              tecnologia: {
                select: {
                  id: true,
                  nome: true,
                  slug: true,
                  descricao: true,
                },
              },
            },
          },
        },
      }),
    );
  });

  it('rejeita favoritar um conteúdo inexistente', async () => {
    prisma.conteudo.findUnique.mockResolvedValue(null);

    await expect(
      service.favoritar('usuario-1', 'conteudo-inexistente'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.favorito.upsert).not.toHaveBeenCalled();
  });
});
