import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

interface TopicoPesquisa {
  tipo: 'exemplo';
  exemploId: string;
  titulo: string;
}

interface AssuntoPesquisa {
  tipo: 'conteudo';
  conteudoId: string;
  titulo: string;
  slug: string;
  topicos: TopicoPesquisa[];
}

interface TecnologiaPesquisa {
  tipo: 'tecnologia';
  tecnologiaId: string;
  nome: string;
  slug: string;
  assuntos: AssuntoPesquisa[];
}

interface AssuntoInterno {
  resultado: AssuntoPesquisa;
  ordem: number;
  topicos: Map<string, { resultado: TopicoPesquisa; ordem: number }>;
}

interface TecnologiaInterna {
  resultado: TecnologiaPesquisa;
  assuntos: Map<string, AssuntoInterno>;
}

export interface ResultadoPesquisaApi {
  termo: string;
  grupos: TecnologiaPesquisa[];
  total: number;
}

const incluirDetalhesTecnologia = {
  conteudos: {
    orderBy: [{ ordem: 'asc' }, { createdAt: 'asc' }],
    include: {
      exemplos: {
        orderBy: [{ ordem: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, titulo: true, ordem: true },
      },
    },
  },
} satisfies Prisma.TecnologiaInclude;

const incluirTecnologiaConteudo = {
  tecnologia: { select: { id: true, nome: true, slug: true } },
  exemplos: {
    orderBy: [{ ordem: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, titulo: true, ordem: true },
  },
} satisfies Prisma.ConteudoInclude;

const incluirConteudoExemplo = {
  conteudo: {
    select: {
      id: true,
      titulo: true,
      slug: true,
      ordem: true,
      tecnologia: { select: { id: true, nome: true, slug: true } },
    },
  },
} satisfies Prisma.ExemploCodigoInclude;

@Injectable()
export class PesquisaService {
  constructor(private readonly prisma: PrismaService) {}

  async buscar(termoBruto: string): Promise<ResultadoPesquisaApi> {
    const termo = termoBruto.trim();
    if (termo.length < 2) {
      throw new BadRequestException(
        'O termo de pesquisa deve ter pelo menos 2 caracteres.',
      );
    }

    const [tecnologiasIds, conteudosIds, exemplosIds] = await Promise.all([
      this.prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT "id"
        FROM "tecnologias"
        WHERE strpos(unaccent(lower("nome")), unaccent(lower(${termo}))) > 0
      `),
      this.prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT "id"
        FROM "conteudos"
        WHERE strpos(unaccent(lower("titulo")), unaccent(lower(${termo}))) > 0
      `),
      this.prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT "id"
        FROM "exemplos_codigo"
        WHERE strpos(unaccent(lower("titulo")), unaccent(lower(${termo}))) > 0
      `),
    ]);

    const [tecnologias, conteudos, exemplos] = await Promise.all([
      tecnologiasIds.length
        ? this.prisma.tecnologia.findMany({
            where: { id: { in: tecnologiasIds.map(({ id }) => id) } },
            orderBy: { nome: 'asc' },
            include: incluirDetalhesTecnologia,
          })
        : [],
      conteudosIds.length
        ? this.prisma.conteudo.findMany({
            where: { id: { in: conteudosIds.map(({ id }) => id) } },
            orderBy: [{ tecnologiaId: 'asc' }, { ordem: 'asc' }],
            include: incluirTecnologiaConteudo,
          })
        : [],
      exemplosIds.length
        ? this.prisma.exemploCodigo.findMany({
            where: { id: { in: exemplosIds.map(({ id }) => id) } },
            orderBy: [{ conteudoId: 'asc' }, { ordem: 'asc' }],
            include: incluirConteudoExemplo,
          })
        : [],
    ]);

    const grupos = new Map<string, TecnologiaInterna>();
    const grupoPara = (tecnologia: {
      id: string;
      nome: string;
      slug: string;
    }): TecnologiaInterna => {
      let grupo = grupos.get(tecnologia.id);
      if (!grupo) {
        grupo = {
          resultado: {
            tipo: 'tecnologia',
            tecnologiaId: tecnologia.id,
            nome: tecnologia.nome,
            slug: tecnologia.slug,
            assuntos: [],
          },
          assuntos: new Map(),
        };
        grupos.set(tecnologia.id, grupo);
      }
      return grupo;
    };

    const adicionarAssunto = (
      tecnologia: { id: string; nome: string; slug: string },
      conteudo: { id: string; titulo: string; slug: string; ordem: number },
      topicos: { id: string; titulo: string; ordem: number }[],
    ): void => {
      const grupo = grupoPara(tecnologia);
      let assunto = grupo.assuntos.get(conteudo.id);
      if (!assunto) {
        assunto = {
          resultado: {
            tipo: 'conteudo',
            conteudoId: conteudo.id,
            titulo: conteudo.titulo,
            slug: conteudo.slug,
            topicos: [],
          },
          ordem: conteudo.ordem,
          topicos: new Map(),
        };
        grupo.assuntos.set(conteudo.id, assunto);
      }

      for (const topico of topicos) {
        if (!assunto.topicos.has(topico.id)) {
          assunto.topicos.set(topico.id, {
            resultado: {
              tipo: 'exemplo',
              exemploId: topico.id,
              titulo: topico.titulo,
            },
            ordem: topico.ordem,
          });
        }
      }
    };

    for (const tecnologia of tecnologias) {
      grupoPara(tecnologia);
      for (const conteudo of tecnologia.conteudos) {
        adicionarAssunto(tecnologia, conteudo, conteudo.exemplos);
      }
    }

    for (const conteudo of conteudos) {
      adicionarAssunto(conteudo.tecnologia, conteudo, conteudo.exemplos);
    }

    for (const exemplo of exemplos) {
      adicionarAssunto(exemplo.conteudo.tecnologia, exemplo.conteudo, [
        exemplo,
      ]);
    }

    const gruposOrdenados = [...grupos.values()]
      .sort((a, b) => a.resultado.nome.localeCompare(b.resultado.nome))
      .map((grupo) => ({
        ...grupo.resultado,
        assuntos: [...grupo.assuntos.values()]
          .sort((a, b) => a.ordem - b.ordem)
          .map((assunto) => ({
            ...assunto.resultado,
            topicos: [...assunto.topicos.values()]
              .sort((a, b) => a.ordem - b.ordem)
              .map(({ resultado }) => resultado),
          })),
      }));

    const total = gruposOrdenados.reduce(
      (soma, grupo) =>
        soma +
        1 +
        grupo.assuntos.reduce(
          (subtotal, assunto) => subtotal + 1 + assunto.topicos.length,
          0,
        ),
      0,
    );

    return { termo, grupos: gruposOrdenados, total };
  }
}
