import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Categoria, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarCategoriaDto, CriarCategoriaDto } from './dto';
import { gerarSlug } from './slug';

const NAO_ENCONTRADA = 'A categoria selecionada não foi encontrada.';
const NOME_DUPLICADO = 'Já existe uma categoria com este nome.';

@Injectable()
export class CategoriasService {
  constructor(private readonly prisma: PrismaService) {}

  listar(): Promise<Categoria[]> {
    return this.prisma.categoria.findMany({
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    });
  }

  async buscarPorId(id: string): Promise<Categoria> {
    const categoria = await this.prisma.categoria.findUnique({ where: { id } });
    if (!categoria) throw new NotFoundException(NAO_ENCONTRADA);
    return categoria;
  }

  async buscarPorSlug(slug: string): Promise<Categoria> {
    const categoria = await this.prisma.categoria.findUnique({
      where: { slug: slug.trim().toLowerCase() },
    });
    if (!categoria) throw new NotFoundException(NAO_ENCONTRADA);
    return categoria;
  }

  async criar(dto: CriarCategoriaDto): Promise<Categoria> {
    const nome = dto.nome.trim();
    const slug = this.slugDoNome(nome);
    await this.garantirNomeLivre(nome, slug);

    const ordem = dto.ordem ?? (await this.proximaOrdem());

    try {
      return await this.prisma.categoria.create({
        data: {
          nome,
          slug,
          descricao: dto.descricao ?? '',
          icone: dto.icone || null,
          ordem,
        },
      });
    } catch (error) {
      this.traduzirConflito(error);
      throw error;
    }
  }

  async atualizar(id: string, dto: AtualizarCategoriaDto): Promise<Categoria> {
    const atual = await this.buscarPorId(id);
    const data: Prisma.CategoriaUpdateInput = {};

    if (dto.nome !== undefined && dto.nome !== atual.nome) {
      const slug = this.slugDoNome(dto.nome);
      await this.garantirNomeLivre(dto.nome, slug, id);
      // O slug acompanha o nome para que a URL pública continue consistente.
      data.nome = dto.nome;
      data.slug = slug;
    }
    if (dto.descricao !== undefined) data.descricao = dto.descricao;
    if (dto.icone !== undefined) data.icone = dto.icone || null;
    if (dto.ordem !== undefined) data.ordem = dto.ordem;

    try {
      return await this.prisma.categoria.update({ where: { id }, data });
    } catch (error) {
      this.traduzirConflito(error);
      if (this.codigoPrisma(error) === 'P2025') {
        throw new NotFoundException(NAO_ENCONTRADA);
      }
      throw error;
    }
  }

  async excluir(id: string): Promise<{ mensagem: string }> {
    const categoria = await this.buscarPorId(id);

    const vinculadas = await this.prisma.tecnologia.count({
      where: { categoriaId: id },
    });
    if (vinculadas > 0) {
      throw this.exclusaoBloqueada(categoria.nome, vinculadas);
    }

    try {
      await this.prisma.categoria.delete({ where: { id } });
    } catch (error) {
      // Corrida: uma tecnologia foi vinculada (FK Restrict) ou a categoria já sumiu.
      if (this.codigoPrisma(error) === 'P2003') {
        throw this.exclusaoBloqueada(categoria.nome);
      }
      if (this.codigoPrisma(error) === 'P2025') {
        throw new NotFoundException(NAO_ENCONTRADA);
      }
      throw error;
    }
    return { mensagem: 'Categoria excluída com sucesso.' };
  }

  private slugDoNome(nome: string): string {
    const slug = gerarSlug(nome);
    if (!slug) {
      throw new BadRequestException({
        message: 'O nome da categoria deve conter letras ou números.',
        campo: 'nome',
      });
    }
    return slug;
  }

  private async garantirNomeLivre(
    nome: string,
    slug: string,
    ignorarId?: string,
  ): Promise<void> {
    const existente = await this.prisma.categoria.findFirst({
      where: {
        OR: [{ nome: { equals: nome, mode: 'insensitive' } }, { slug }],
        ...(ignorarId ? { NOT: { id: ignorarId } } : {}),
      },
    });
    if (existente) {
      throw new ConflictException({ message: NOME_DUPLICADO, campo: 'nome' });
    }
  }

  private exclusaoBloqueada(nome: string, quantidade?: number) {
    const detalhe =
      quantidade === undefined
        ? 'ela possui tecnologias vinculadas'
        : `ela possui ${quantidade} tecnologia(s) vinculada(s)`;
    return new ConflictException({
      message: `Não é possível excluir a categoria "${nome}": ${detalhe}. Altere ou remova os vínculos antes de excluir.`,
    });
  }

  private async proximaOrdem(): Promise<number> {
    const { _max } = await this.prisma.categoria.aggregate({
      _max: { ordem: true },
    });
    return (_max.ordem ?? 0) + 1;
  }

  private codigoPrisma(error: unknown): string | undefined {
    return error instanceof Prisma.PrismaClientKnownRequestError
      ? error.code
      : undefined;
  }

  /** Duas requisições simultâneas podem passar pela checagem prévia. */
  private traduzirConflito(error: unknown): void {
    if (this.codigoPrisma(error) === 'P2002') {
      throw new ConflictException({ message: NOME_DUPLICADO, campo: 'nome' });
    }
  }
}
