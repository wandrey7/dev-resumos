import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ConteudosService } from './conteudos.service';

describe('ConteudosService', () => {
  let prisma: {
    tecnologia: { findUnique: jest.Mock };
    conteudo: {
      create: jest.Mock;
      delete: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };
  let service: ConteudosService;

  beforeEach(() => {
    prisma = {
      tecnologia: { findUnique: jest.fn().mockResolvedValue({ id: 'tec-1' }) },
      conteudo: {
        create: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new ConteudosService(prisma as unknown as PrismaService);
  });

  it('lists contents ordered by technology and display order', async () => {
    prisma.conteudo.findMany.mockResolvedValue([]);

    await service.listar();

    expect(prisma.conteudo.findMany).toHaveBeenCalledWith({
      orderBy: [
        { tecnologiaId: 'asc' },
        { ordem: 'asc' },
        { createdAt: 'asc' },
      ],
    });
  });

  it('returns an existing content by ID and rejects an unknown technology on update', async () => {
    const current = { id: 'content-1' };
    prisma.conteudo.findUnique.mockResolvedValue(current);
    await expect(service.buscarPorId('content-1')).resolves.toBe(current);

    prisma.tecnologia.findUnique.mockResolvedValue(null);
    await expect(
      service.atualizar('content-1', { tecnologiaId: 'missing' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.conteudo.update).not.toHaveBeenCalled();
  });

  it('creates content with an accent-normalized slug and database-compatible order', async () => {
    prisma.conteudo.create.mockResolvedValue({ id: 'content-1' });

    await expect(
      service.criar({
        tecnologiaId: 'tec-1',
        titulo: 'Ordenação Básica',
        texto: 'Resumo',
      }),
    ).resolves.toEqual({ id: 'content-1' });

    expect(prisma.conteudo.create).toHaveBeenCalledWith({
      data: {
        tecnologiaId: 'tec-1',
        titulo: 'Ordenação Básica',
        texto: 'Resumo',
        slug: 'ordenacao-basica',
        ordem: 0,
      },
    });
  });

  it('rejects creation for an unknown technology', async () => {
    prisma.tecnologia.findUnique.mockResolvedValue(null);

    await expect(
      service.criar({
        tecnologiaId: 'missing',
        titulo: 'Conteúdo',
        texto: 'Resumo',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.conteudo.create).not.toHaveBeenCalled();
  });

  it('returns 404 for an unknown content ID', async () => {
    prisma.conteudo.findUnique.mockResolvedValue(null);

    await expect(service.buscarPorId('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.atualizar('missing', { titulo: 'Novo' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.excluir('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.conteudo.update).not.toHaveBeenCalled();
    expect(prisma.conteudo.delete).not.toHaveBeenCalled();
  });

  it('regenerates the slug when the title changes and maps collisions to 409', async () => {
    prisma.conteudo.findUnique.mockResolvedValue({ id: 'content-1' });
    prisma.conteudo.update.mockResolvedValue({ id: 'content-1' });

    await service.atualizar('content-1', { titulo: 'Novo Título' });

    expect(prisma.conteudo.update).toHaveBeenCalledWith({
      where: { id: 'content-1' },
      data: { titulo: 'Novo Título', slug: 'novo-titulo' },
    });

    prisma.conteudo.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint', {
        code: 'P2002',
        clientVersion: '6.19.3',
      }),
    );
    await expect(
      service.criar({
        tecnologiaId: 'tec-1',
        titulo: 'Mesmo título',
        texto: 'Resumo',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('deletes the content through Prisma so database cascade removes its examples', async () => {
    prisma.conteudo.findUnique.mockResolvedValue({ id: 'content-1' });
    prisma.conteudo.delete.mockResolvedValue({ id: 'content-1' });

    await expect(service.excluir('content-1')).resolves.toEqual({
      mensagem: 'Conteúdo excluído com sucesso.',
    });
    expect(prisma.conteudo.delete).toHaveBeenCalledWith({
      where: { id: 'content-1' },
    });
  });
});
