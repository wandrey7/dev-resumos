import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ExemplosService } from './exemplos.service';

describe('ExemplosService', () => {
  let prisma: {
    conteudo: { findUnique: jest.Mock };
    exemploCodigo: {
      create: jest.Mock;
      delete: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };
  let service: ExemplosService;

  beforeEach(() => {
    prisma = {
      conteudo: {
        findUnique: jest.fn().mockResolvedValue({ id: 'content-1' }),
      },
      exemploCodigo: {
        create: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new ExemplosService(prisma as unknown as PrismaService);
  });

  it('lists examples ordered by content and display order', async () => {
    prisma.exemploCodigo.findMany.mockResolvedValue([]);

    await service.listar();

    expect(prisma.exemploCodigo.findMany).toHaveBeenCalledWith({
      orderBy: [{ conteudoId: 'asc' }, { ordem: 'asc' }, { createdAt: 'asc' }],
    });
  });

  it('creates, updates, and deletes examples using their API IDs', async () => {
    const example = { id: 'example-1' };
    prisma.exemploCodigo.create.mockResolvedValue(example);
    prisma.exemploCodigo.findUnique.mockResolvedValue(example);
    prisma.exemploCodigo.update.mockResolvedValue(example);
    prisma.exemploCodigo.delete.mockResolvedValue(example);

    await expect(service.buscarPorId('example-1')).resolves.toBe(example);
    await expect(
      service.criar({
        conteudoId: 'content-1',
        titulo: 'Demonstração',
        linguagem: 'typescript',
        codigo: 'const x = 1;',
        ordem: 0,
      }),
    ).resolves.toBe(example);
    expect(prisma.exemploCodigo.create).toHaveBeenCalledWith({
      data: {
        conteudoId: 'content-1',
        titulo: 'Demonstração',
        linguagem: 'typescript',
        codigo: 'const x = 1;',
        explicacao: undefined,
        ordem: 0,
      },
    });

    await expect(service.atualizar('example-1', { ordem: 2 })).resolves.toBe(
      example,
    );
    expect(prisma.exemploCodigo.update).toHaveBeenCalledWith({
      where: { id: 'example-1' },
      data: { ordem: 2 },
    });

    await expect(service.excluir('example-1')).resolves.toEqual({
      mensagem: 'Exemplo excluído com sucesso.',
    });
  });

  it('rejects creation or update when the related content does not exist', async () => {
    prisma.conteudo.findUnique.mockResolvedValue(null);

    await expect(
      service.criar({
        conteudoId: 'missing',
        titulo: 'Exemplo',
        linguagem: 'ts',
        codigo: 'x',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    prisma.exemploCodigo.findUnique.mockResolvedValue({ id: 'example-1' });
    await expect(
      service.atualizar('example-1', { conteudoId: 'missing' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.exemploCodigo.create).not.toHaveBeenCalled();
    expect(prisma.exemploCodigo.update).not.toHaveBeenCalled();
  });

  it('returns 404 for unknown example IDs', async () => {
    prisma.exemploCodigo.findUnique.mockResolvedValue(null);

    await expect(service.buscarPorId('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.atualizar('missing', { titulo: 'Novo' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.excluir('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.exemploCodigo.update).not.toHaveBeenCalled();
    expect(prisma.exemploCodigo.delete).not.toHaveBeenCalled();
  });
});
