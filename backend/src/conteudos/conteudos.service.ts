import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarConteudoDto, CriarConteudoDto } from './dto';

@Injectable()
export class ConteudosService {
  constructor(private readonly prisma: PrismaService) {}

  listar() {
    return this.prisma.conteudo.findMany({
      orderBy: [
        { tecnologiaId: 'asc' },
        { ordem: 'asc' },
        { createdAt: 'asc' },
      ],
    });
  }

  async buscarPorId(id: string) {
    const conteudo = await this.prisma.conteudo.findUnique({ where: { id } });
    if (!conteudo) {
      throw new NotFoundException('O conteúdo selecionado não foi encontrado.');
    }
    return conteudo;
  }

  async criar(dto: CriarConteudoDto) {
    await this.validarTecnologia(dto.tecnologiaId);
    try {
      return await this.prisma.conteudo.create({
        data: {
          tecnologiaId: dto.tecnologiaId,
          titulo: dto.titulo,
          texto: dto.texto,
          slug: dto.slug ?? this.slugParaTitulo(dto.titulo),
          ordem: dto.ordem ?? 0,
        },
      });
    } catch (error) {
      this.tratarErroPrisma(error);
      throw error;
    }
  }

  async atualizar(id: string, dto: AtualizarConteudoDto) {
    await this.buscarPorId(id);
    if (dto.tecnologiaId !== undefined) {
      await this.validarTecnologia(dto.tecnologiaId);
    }

    try {
      return await this.prisma.conteudo.update({
        where: { id },
        data: {
          ...dto,
          ...(dto.titulo !== undefined && dto.slug === undefined
            ? { slug: this.slugParaTitulo(dto.titulo) }
            : {}),
        },
      });
    } catch (error) {
      this.tratarErroPrisma(error);
      throw error;
    }
  }

  async excluir(id: string): Promise<{ mensagem: string }> {
    await this.buscarPorId(id);
    try {
      await this.prisma.conteudo.delete({ where: { id } });
      return { mensagem: 'Conteúdo excluído com sucesso.' };
    } catch (error) {
      this.tratarErroPrisma(error);
      throw error;
    }
  }

  private async validarTecnologia(tecnologiaId: string): Promise<void> {
    const tecnologia = await this.prisma.tecnologia.findUnique({
      where: { id: tecnologiaId },
      select: { id: true },
    });
    if (!tecnologia) {
      throw new NotFoundException(
        'A tecnologia selecionada não foi encontrada.',
      );
    }
  }

  private slugParaTitulo(titulo: string): string {
    const slug = titulo
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!slug) {
      throw new BadRequestException(
        'O título do conteúdo precisa gerar um slug válido.',
      );
    }
    return slug;
  }

  private tratarErroPrisma(error: unknown): void {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return;
    if (error.code === 'P2002') {
      throw new ConflictException(
        'Já existe um conteúdo com este slug para a tecnologia selecionada.',
      );
    }
    if (error.code === 'P2003') {
      throw new NotFoundException(
        'A tecnologia selecionada não foi encontrada.',
      );
    }
    if (error.code === 'P2025') {
      throw new NotFoundException('O conteúdo selecionado não foi encontrado.');
    }
  }
}
