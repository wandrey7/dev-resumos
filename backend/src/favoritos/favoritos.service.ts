import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FavoritoComConteudo } from './dto';

const incluirConteudo = {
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
} as const;

@Injectable()
export class FavoritosService {
  constructor(private readonly prisma: PrismaService) {}

  listar(usuarioId: string): Promise<FavoritoComConteudo[]> {
    return this.prisma.favorito.findMany({
      where: { usuarioId },
      include: incluirConteudo,
      orderBy: { criadoEm: 'desc' },
    });
  }

  async favoritar(
    usuarioId: string,
    conteudoId: string,
  ): Promise<FavoritoComConteudo> {
    await this.validarConteudo(conteudoId);

    // O upsert torna a operação idempotente: favoritar de novo não duplica
    // nem devolve erro de chave única.
    return this.prisma.favorito.upsert({
      where: { usuarioId_conteudoId: { usuarioId, conteudoId } },
      update: {},
      create: { usuarioId, conteudoId },
      include: incluirConteudo,
    });
  }

  async remover(
    usuarioId: string,
    conteudoId: string,
  ): Promise<{ mensagem: string }> {
    await this.prisma.favorito.deleteMany({
      where: { usuarioId, conteudoId },
    });
    return { mensagem: 'Conteúdo removido dos favoritos.' };
  }

  private async validarConteudo(conteudoId: string): Promise<void> {
    const conteudo = await this.prisma.conteudo.findUnique({
      where: { id: conteudoId },
      select: { id: true },
    });
    if (!conteudo) {
      throw new NotFoundException('O conteúdo selecionado não foi encontrado.');
    }
  }
}
