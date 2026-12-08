export interface Usuario {
  id: string;
  nome: string;
  email: string;
  perfil: 'admin' | 'usuario';
  criadoEm: string;
}

export interface Categoria {
  id: string;
  nome: string;
  slug: string;
  descricao: string;
  icone?: string;
  ordem?: number;
}

export interface Tecnologia {
  id: string;
  nome: string;
  slug: string;
  descricao: string;
  categoriaId: string;
  categoriaNome?: string;
  popular: boolean;
  recente: boolean;
  icone?: string;
  resumo?: string;
  versao?: string;
}

export interface DadosTecnologia {
  nome: string;
  descricao: string;
  categoriaId: string;
  slug?: string;
  resumo?: string;
  versao?: string;
  icone?: string;
  popular?: boolean;
  recente?: boolean;
}

export interface TecnologiaComCategoria extends Tecnologia {
  categoria: Categoria;
}

export interface Conteudo {
  id: string;
  tecnologiaId: string;
  titulo: string;
  /** Usado como âncora na Tela de tecnologia: /tecnologia/:slug#<slug> */
  slug: string;
  texto: string;
  ordem: number;
}

export interface DadosConteudo {
  tecnologiaId: string;
  titulo: string;
  texto: string;
  slug?: string;
  ordem?: number;
}

export interface ExemploCodigo {
  id: string;
  conteudoId: string;
  titulo: string;
  linguagem: string;
  codigo: string;
  explicacao?: string | null;
  ordem?: number;
}

export interface DadosExemploCodigo {
  conteudoId: string;
  titulo: string;
  linguagem: string;
  codigo: string;
  explicacao?: string | null;
  ordem?: number;
}

export interface ConteudoComExemplos extends Conteudo {
  exemplos: ExemploCodigo[];
}

/** Conteúdo de um favorito, com a tecnologia resumida pela API. */
export interface ConteudoFavorito extends Conteudo {
  tecnologia: Pick<Tecnologia, 'id' | 'nome' | 'slug' | 'descricao'>;
}

export interface Favorito {
  id: string;
  usuarioId: string;
  conteudoId: string;
  criadoEm: string;
  conteudo: ConteudoFavorito;
}

export interface TecnologiaDetalhada extends TecnologiaComCategoria {
  conteudos: ConteudoComExemplos[];
}

/* ---- Resultado da pesquisa (árvore Tecnologia -> Assunto -> Tópico) ---- */

/** Tópico = ExemploCodigo */
export interface NoTopico {
  tipo: 'exemplo';
  exemploId: string;
  titulo: string;
}

/** Assunto = Conteudo */
export interface NoAssunto {
  tipo: 'conteudo';
  conteudoId: string;
  titulo: string;
  slug: string;
  topicos: NoTopico[];
}

export interface NoTecnologia {
  tipo: 'tecnologia';
  tecnologiaId: string;
  nome: string;
  slug: string;
  assuntos: NoAssunto[];
}

export interface ResultadoPesquisa {
  /** Termo já sem espaços nas pontas. */
  termo: string;
  grupos: NoTecnologia[];
  /** Total de itens listados: cada assunto e cada tópico exibido conta 1. */
  total: number;
}
