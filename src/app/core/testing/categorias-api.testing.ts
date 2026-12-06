import { HttpTestingController } from '@angular/common/http/testing';
import { Categoria } from '../models/models';
import { API_URL } from '../services/auth.service';

/** Categorias como a API as devolve (mesmos slugs do seed do back-end). */
export const CATEGORIAS_API: Categoria[] = [
  { id: 'cat-1', nome: 'Linguagens', slug: 'linguagens', descricao: 'Linguagens de programação.', icone: 'code', ordem: 1 },
  { id: 'cat-2', nome: 'Desenvolvimento', slug: 'desenvolvimento', descricao: 'Conceitos e arquitetura.', icone: 'cpu', ordem: 2 },
  { id: 'cat-3', nome: 'Banco de Dados', slug: 'banco-de-dados', descricao: 'Bancos relacionais e NoSQL.', icone: 'database', ordem: 3 },
  { id: 'cat-4', nome: 'Ferramentas', slug: 'ferramentas', descricao: 'Fluxo de trabalho dev.', icone: 'tool', ordem: 4 },
  { id: 'cat-5', nome: 'Frameworks', slug: 'frameworks', descricao: 'Frameworks web e APIs.', icone: 'layers', ordem: 5 },
  { id: 'cat-6', nome: 'Web', slug: 'web', descricao: 'Padrões e ecossistema web.', icone: 'globe', ordem: 6 },
];

export const URL_CATEGORIAS = `${API_URL}/categorias`;
export const urlCategoriaPorSlug = (slug: string) => `${URL_CATEGORIAS}/slug/${slug}`;

export function categoriaApi(slug: string): Categoria {
  const categoria = CATEGORIAS_API.find((item) => item.slug === slug);
  if (!categoria) throw new Error(`Categoria de teste inexistente: ${slug}`);
  return categoria;
}

/** Responde a listagem `GET /categorias` pendente. */
export function responderListaDeCategorias(
  http: HttpTestingController,
  lista: Categoria[] = CATEGORIAS_API,
): void {
  http.expectOne({ method: 'GET', url: URL_CATEGORIAS }).flush(lista);
}
