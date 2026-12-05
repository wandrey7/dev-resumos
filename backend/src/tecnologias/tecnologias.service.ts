import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarTecnologiaDto, CriarTecnologiaDto } from './dto';

const incluirCategoria = { categoria: true } satisfies Prisma.TecnologiaInclude;

const incluirDetalhes = {
  categoria: true,
  conteudos: {
    orderBy: { ordem: 'asc' },
    include: {
      exemplos: { orderBy: { ordem: 'asc' } },
    },
  },
} satisfies Prisma.TecnologiaInclude;

@Injectable()
export class TecnologiasService {
  constructor(private readonly prisma: PrismaService) {}

  listar() {
    return this.prisma.tecnologia.findMany({
      include: incluirCategoria,
      orderBy: { nome: 'asc' },
    });
  }

  listarPopulares() {
    return this.prisma.tecnologia.findMany({
      where: { popular: true },
      include: incluirCategoria,
      orderBy: { nome: 'asc' },
    });
  }

  listarRecentes() {
    return this.prisma.tecnologia.findMany({
      where: { recente: true },
      include: incluirCategoria,
      orderBy: { createdAt: 'desc' },
    });
  }

  async buscarPorSlug(slug: string) {
    const tecnologia = await this.prisma.tecnologia.findUnique({
      where: { slug },
      include: incluirDetalhes,
    });
    if (!tecnologia) {
      throw new NotFoundException(
        'A tecnologia selecionada não foi encontrada.',
      );
    }
    return tecnologia;
  }

  async buscarPorId(id: string) {
    const tecnologia = await this.prisma.tecnologia.findUnique({
      where: { id },
      include: incluirDetalhes,
    });
    if (!tecnologia) {
      throw new NotFoundException(
        'A tecnologia selecionada não foi encontrada.',
      );
    }
    return tecnologia;
  }

  async criar(dto: CriarTecnologiaDto) {
    await this.validarCategoria(dto.categoriaId);

    try {
      return await this.prisma.tecnologia.create({
        data: {
          nome: dto.nome,
          slug: dto.slug ?? this.slugParaNome(dto.nome),
          descricao: dto.descricao,
          categoriaId: dto.categoriaId,
          resumo: dto.resumo,
          versao: dto.versao,
          icone: dto.icone,
          popular: dto.popular,
          recente: dto.recente,
        },
        include: incluirCategoria,
      });
    } catch (error) {
      this.tratarErroPrisma(error);
      throw error;
    }
  }

  async atualizar(id: string, dto: AtualizarTecnologiaDto) {
    await this.buscarPorId(id);
    if (dto.categoriaId !== undefined) {
      await this.validarCategoria(dto.categoriaId);
    }

    const data: Prisma.TecnologiaUncheckedUpdateInput = {
      ...dto,
      ...(dto.nome !== undefined && dto.slug === undefined
        ? { slug: this.slugParaNome(dto.nome) }
        : {}),
    };

    try {
      return await this.prisma.tecnologia.update({
        where: { id },
        data,
        include: incluirCategoria,
      });
    } catch (error) {
      this.tratarErroPrisma(error);
      throw error;
    }
  }

  async excluir(id: string): Promise<{ mensagem: string }> {
    await this.buscarPorId(id);

    try {
      await this.prisma.tecnologia.delete({ where: { id } });
      return { mensagem: 'Tecnologia excluída com sucesso.' };
    } catch (error) {
      this.tratarErroPrisma(error);
      throw error;
    }
  }

  private async validarCategoria(categoriaId: string): Promise<void> {
    const categoria = await this.prisma.categoria.findUnique({
      where: { id: categoriaId },
      select: { id: true },
    });
    if (!categoria) {
      throw new NotFoundException(
        'A categoria selecionada não foi encontrada.',
      );
    }
  }

  private slugParaNome(texto: string): string {
    const slug = texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!slug) {
      throw new BadRequestException(
        'O nome da tecnologia precisa gerar um slug válido.',
      );
    }
    return slug;
  }

  private tratarErroPrisma(error: unknown): void {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return;

    if (error.code === 'P2002') {
      throw new ConflictException(
        'Já existe uma tecnologia com este nome ou slug.',
      );
    }
    if (error.code === 'P2003') {
      throw new NotFoundException(
        'A categoria selecionada não foi encontrada.',
      );
    }
    if (error.code === 'P2025') {
      throw new NotFoundException(
        'A tecnologia selecionada não foi encontrada.',
      );
    }
  }
}
