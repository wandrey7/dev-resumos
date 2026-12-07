import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TecnologiasService } from './tecnologias.service';

describe('TecnologiasService', () => {
  let prisma: {
    categoria: { findUnique: jest.Mock };
    tecnologia: {
      create: jest.Mock;
      delete: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };
  let service: TecnologiasService;

  beforeEach(() => {
    prisma = {
      categoria: { findUnique: jest.fn() },
      tecnologia: {
        create: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new TecnologiasService(prisma as unknown as PrismaService);
  });

  it('creates a technology and derives its slug when one is not provided', async () => {
    prisma.categoria.findUnique.mockResolvedValue({ id: 'categoria-1' });
    prisma.tecnologia.create.mockResolvedValue({ id: 'tecnologia-1' });

    await expect(
      service.criar({
        nome: 'Café & TypeScript',
        descricao: 'Descrição',
        categoriaId: 'categoria-1',
      }),
    ).resolves.toEqual({ id: 'tecnologia-1' });

    expect(prisma.tecnologia.create).toHaveBeenCalledWith({
      data: {
        nome: 'Café & TypeScript',
        slug: 'cafe-typescript',
        descricao: 'Descrição',
        categoriaId: 'categoria-1',
        resumo: undefined,
        versao: undefined,
        icone: undefined,
        popular: undefined,
        recente: undefined,
      },
      include: {
        categoria: true,
      },
    });
  });

  it('rejects creation when the category does not exist', async () => {
    prisma.categoria.findUnique.mockResolvedValue(null);

    await expect(
      service.criar({
        nome: 'TypeScript',
        descricao: 'Descrição',
        categoriaId: 'ausente',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.tecnologia.create).not.toHaveBeenCalled();
  });

  it.each(['nome', 'slug'])(
    'maps a duplicate %s to a conflict response',
    async (campo) => {
      prisma.categoria.findUnique.mockResolvedValue({ id: 'categoria-1' });
      prisma.tecnologia.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint', {
          code: 'P2002',
          clientVersion: '6.19.3',
          meta: { target: [campo] },
        }),
      );

      await expect(
        service.criar({
          nome: 'TypeScript',
          descricao: 'Descrição',
          categoriaId: 'categoria-1',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    },
  );

  it('lists technologies with their categories', async () => {
    prisma.tecnologia.findMany.mockResolvedValue([]);

    await service.listar();

    expect(prisma.tecnologia.findMany).toHaveBeenCalledWith({
      include: { categoria: true },
      orderBy: { nome: 'asc' },
    });
  });

  it('returns an ordered database query for popular technologies', async () => {
    prisma.tecnologia.findMany.mockResolvedValue([]);

    await service.listarPopulares();

    expect(prisma.tecnologia.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { popular: true },
        orderBy: { nome: 'asc' },
      }),
    );
  });

  it('returns a technology with contents when its slug exists', async () => {
    const technology = { id: 'tec-typescript', slug: 'typescript' };
    prisma.tecnologia.findUnique.mockResolvedValue(technology);

    await expect(service.buscarPorSlug('typescript')).resolves.toBe(technology);
    expect(prisma.tecnologia.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { slug: 'typescript' } }),
    );
  });

  it('returns a not found response when the requested slug does not exist', async () => {
    prisma.tecnologia.findUnique.mockResolvedValue(null);

    await expect(service.buscarPorSlug('inexistente')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates a technology and regenerates its slug after a name change', async () => {
    prisma.tecnologia.findUnique.mockResolvedValue({ id: 'tec-typescript' });
    prisma.tecnologia.update.mockResolvedValue({ id: 'tec-typescript' });

    await expect(
      service.atualizar('tec-typescript', { nome: 'TypeScript 6' }),
    ).resolves.toEqual({ id: 'tec-typescript' });
    expect(prisma.tecnologia.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'tec-typescript' },
        data: { nome: 'TypeScript 6', slug: 'typescript-6' },
      }),
    );
  });

  it('returns not found when updating a missing technology', async () => {
    prisma.tecnologia.findUnique.mockResolvedValue(null);

    await expect(
      service.atualizar('inexistente', { nome: 'TypeScript' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.tecnologia.update).not.toHaveBeenCalled();
  });

  it('deletes the technology so database cascade rules remove its contents', async () => {
    prisma.tecnologia.findUnique.mockResolvedValue({ id: 'tecnologia-1' });
    prisma.tecnologia.delete.mockResolvedValue({});

    await expect(service.excluir('tecnologia-1')).resolves.toEqual({
      mensagem: 'Tecnologia excluída com sucesso.',
    });
    expect(prisma.tecnologia.delete).toHaveBeenCalledWith({
      where: { id: 'tecnologia-1' },
    });
  });

  it('returns not found when deleting a missing technology', async () => {
    prisma.tecnologia.findUnique.mockResolvedValue(null);

    await expect(service.excluir('inexistente')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.tecnologia.delete).not.toHaveBeenCalled();
  });
});
