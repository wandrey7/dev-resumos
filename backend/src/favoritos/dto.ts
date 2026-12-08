export interface FavoritoComConteudo {
  id: string;
  usuarioId: string;
  conteudoId: string;
  criadoEm: Date;
  conteudo: {
    id: string;
    tecnologiaId: string;
    titulo: string;
    slug: string;
    texto: string;
    ordem: number;
    tecnologia: {
      id: string;
      nome: string;
      slug: string;
      descricao: string;
    };
  };
}
