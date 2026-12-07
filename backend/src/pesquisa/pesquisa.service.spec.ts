import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PesquisaService } from './pesquisa.service';

describe('PesquisaService', () => {
  let prisma: {
    $queryRaw: jest.Mock;
    tecnologia: { findMany: jest.Mock };
    conteudo: { findMany: jest.Mock };
    exemploCodigo: { findMany: jest.Mock };
  };
  let service: PesquisaService;

  beforeEach(() => {
    prisma = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([{ id: 'tec-real' }])
        .mockResolvedValueOnce([{ id: 'conteudo-real' }])
        .mockResolvedValueOnce([{ id: 'exemplo-real' }]),
      tecnologia: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'tec-real',
            nome: 'Café JS',
            slug: 'cafe-js',
            conteudos: [
              {
                id: 'conteudo-real',
                titulo: 'Ordenação',
                slug: 'ordenacao',
                ordem: 0,
                exemplos: [
                  { id: 'exemplo-real', titulo: 'Exemplo útil', ordem: 0 },
                ],
              },
            ],
          },
        ]),
      },
      conteudo: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'conteudo-real',
            titulo: 'Ordenação',
            slug: 'ordenacao',
            ordem: 0,
            tecnologia: { id: 'tec-real', nome: 'Café JS', slug: 'cafe-js' },
            exemplos: [
              { id: 'exemplo-real', titulo: 'Exemplo útil', ordem: 0 },
            ],
          },
        ]),
      },
      exemploCodigo: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'exemplo-real',
            titulo: 'Exemplo útil',
            ordem: 0,
            conteudo: {
              id: 'conteudo-real',
              titulo: 'Ordenação',
              slug: 'ordenacao',
              ordem: 0,
              tecnologia: { id: 'tec-real', nome: 'Café JS', slug: 'cafe-js' },
            },
          },
        ]),
      },
    };
    service = new PesquisaService(prisma as unknown as PrismaService);
  });

  it('searches accent-insensitively with parameterized SQL and returns grouped real IDs and types', async () => {
    const result = await service.buscar(' CAFÉ ');

    expect(result.termo).toBe('CAFÉ');
    expect(result.grupos).toEqual([
      {
        tipo: 'tecnologia',
        tecnologiaId: 'tec-real',
        nome: 'Café JS',
        slug: 'cafe-js',
        assuntos: [
          {
            tipo: 'conteudo',
            conteudoId: 'conteudo-real',
            titulo: 'Ordenação',
            slug: 'ordenacao',
            topicos: [
              {
                tipo: 'exemplo',
                exemploId: 'exemplo-real',
                titulo: 'Exemplo útil',
              },
            ],
          },
        ],
      },
    ]);

    for (const [query] of prisma.$queryRaw.mock.calls as [Prisma.Sql][]) {
      expect(query.sql).toContain('unaccent(lower(');
      expect(query.sql).toContain('strpos(');
      expect(query.values).toContain('CAFÉ');
    }
    expect(prisma.tecnologia.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: ['tec-real'] } } }),
    );
    expect(prisma.conteudo.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: ['conteudo-real'] } } }),
    );
    expect(prisma.exemploCodigo.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: ['exemplo-real'] } } }),
    );
  });

  it('rejects terms shorter than two characters without querying PostgreSQL', async () => {
    await expect(service.buscar(' a ')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});
