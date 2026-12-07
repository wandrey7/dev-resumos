import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarExemploDto, CriarExemploDto } from './dto';

@Injectable()
export class ExemplosService {
  constructor(private readonly prisma: PrismaService) {}

  listar() {
    return this.prisma.exemploCodigo.findMany({
      orderBy: [{ conteudoId: 'asc' }, { ordem: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async buscarPorId(id: string) {
    const exemplo = await this.prisma.exemploCodigo.findUnique({
      where: { id },
    });
    if (!exemplo) {
      throw new NotFoundException('O exemplo selecionado não foi encontrado.');
    }
    return exemplo;
  }

  async criar(dto: CriarExemploDto) {
    await this.validarConteudo(dto.conteudoId);
    try {
      return await this.prisma.exemploCodigo.create({
        data: {
          conteudoId: dto.conteudoId,
          titulo: dto.titulo,
          linguagem: dto.linguagem,
          codigo: dto.codigo,
          explicacao: dto.explicacao,
          ordem: dto.ordem ?? 0,
        },
      });
    } catch (error) {
      this.tratarErroPrisma(error);
      throw error;
    }
  }

  async atualizar(id: string, dto: AtualizarExemploDto) {
    await this.buscarPorId(id);
    if (dto.conteudoId !== undefined) {
      await this.validarConteudo(dto.conteudoId);
    }
    try {
      return await this.prisma.exemploCodigo.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      this.tratarErroPrisma(error);
      throw error;
    }
  }

  async excluir(id: string): Promise<{ mensagem: string }> {
    await this.buscarPorId(id);
    try {
      await this.prisma.exemploCodigo.delete({ where: { id } });
      return { mensagem: 'Exemplo excluído com sucesso.' };
    } catch (error) {
      this.tratarErroPrisma(error);
      throw error;
    }
  }

  private async validarConteudo(conteudoId: string): Promise<void> {
    const conteudo = await this.prisma.conteudo.findUnique({
      where: { id: conteudoId },
      select: { id: true },
    });
    if (!conteudo) {
      throw new NotFoundException('O conteúdo associado não foi encontrado.');
    }
  }

  private tratarErroPrisma(error: unknown): void {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return;
    if (error.code === 'P2003') {
      throw new NotFoundException('O conteúdo associado não foi encontrado.');
    }
    if (error.code === 'P2025') {
      throw new NotFoundException('O exemplo selecionado não foi encontrado.');
    }
  }
}
