import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Categoria } from '../models/models';

const CATEGORIAS_SEMEADAS: Categoria[] = [
  {
    id: 'cat-1',
    nome: 'Linguagens',
    slug: 'linguagens',
    descricao:
      'Linguagens de programação compiladas e interpretadas para desenvolvimento de software moderno.',
    icone: 'code',
    ordem: 1,
  },
  {
    id: 'cat-2',
    nome: 'Desenvolvimento',
    slug: 'desenvolvimento',
    descricao:
      'Conceitos, tipagens avançadas, arquitetura e fundamentos de engenharia de software.',
    icone: 'cpu',
    ordem: 2,
  },
  {
    id: 'cat-3',
    nome: 'Banco de Dados',
    slug: 'banco-de-dados',
    descricao:
      'Sistemas gerenciadores de banco de dados relacionais e NoSQL, sintaxe SQL e modelagem.',
    icone: 'database',
    ordem: 3,
  },
  {
    id: 'cat-4',
    nome: 'Ferramentas',
    slug: 'ferramentas',
    descricao:
      'Controle de versão, containers, empacotadores e utilitários indispensáveis do fluxo dev.',
    icone: 'tool',
    ordem: 4,
  },
  {
    id: 'cat-5',
    nome: 'Frameworks',
    slug: 'frameworks',
    descricao:
      'Frameworks robustos para construção de interfaces web, APIs escaláveis e ecossistemas.',
    icone: 'layers',
    ordem: 5,
  },
  {
    id: 'cat-6',
    nome: 'Web',
    slug: 'web',
    descricao: 'Padrões web, ecossistema do navegador, JavaScript moderno, APIs e estilização.',
    icone: 'globe',
    ordem: 6,
  },
];

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  // Temporary catalog aligned with Prisma seed IDs until the categories API is ready.
  listar(): Observable<Categoria[]> {
    return of(CATEGORIAS_SEMEADAS.map((categoria) => ({ ...categoria })));
  }
}
