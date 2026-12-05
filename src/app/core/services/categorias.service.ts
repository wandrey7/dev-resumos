import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Categoria } from '../models/models';
import { API_URL, AuthService } from './auth.service';
import { DadosService } from './dados.service';

export interface DadosCategoria {
  nome: string;
  descricao?: string;
  icone?: string;
  ordem?: number;
}

/** Erro de uma chamada à API de categorias, já com mensagem pronta para exibir. */
export class ErroCategoria extends Error {
  constructor(
    mensagem: string,
    readonly status: number,
    readonly campo?: string,
  ) {
    super(mensagem);
    this.name = 'ErroCategoria';
  }
}

const MENSAGEM_GENERICA = 'Não foi possível concluir a ação. Tente novamente.';

function traduzirErro(error: unknown): ErroCategoria {
  if (error instanceof ErroCategoria) return error;
  if (!(error instanceof HttpErrorResponse)) return new ErroCategoria(MENSAGEM_GENERICA, -1);

  if (error.status === 0) {
    return new ErroCategoria(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      0,
    );
  }
  if (error.status === 401) {
    return new ErroCategoria('Sua sessão expirou. Entre novamente para continuar.', 401);
  }
  if (error.status === 403) {
    return new ErroCategoria('Você não tem permissão para realizar esta ação.', 403);
  }

  const corpo = error.error as { message?: string | string[]; campo?: string } | null;
  const mensagem = Array.isArray(corpo?.message) ? corpo.message.join(' ') : corpo?.message;
  return new ErroCategoria(mensagem || MENSAGEM_GENERICA, error.status, corpo?.campo);
}

function ordenar(categorias: Categoria[]): Categoria[] {
  return [...categorias].sort(
    (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0) || a.nome.localeCompare(b.nome, 'pt-BR'),
  );
}

/**
 * Acesso à API de categorias. Leituras são públicas; criar, editar e excluir
 * enviam o token e exigem perfil admin no servidor.
 */
@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly dados = inject(DadosService);

  private readonly _categorias = signal<Categoria[]>([]);
  private readonly _carregando = signal(false);
  private readonly _carregada = signal(false);
  private readonly _erro = signal<string | null>(null);
  private emAndamento: Promise<void> | null = null;

  readonly categorias = this._categorias.asReadonly();
  readonly carregando = this._carregando.asReadonly();
  /** Verdadeiro depois que a lista foi obtida da API ao menos uma vez. */
  readonly carregada = this._carregada.asReadonly();
  /** Mensagem do último erro ao carregar a lista; `null` quando está tudo certo. */
  readonly erro = this._erro.asReadonly();

  /** Busca a lista na API. Nunca rejeita: falhas ficam em `erro()`. */
  carregar(): Promise<void> {
    if (this.emAndamento) return this.emAndamento;

    this._carregando.set(true);
    this._erro.set(null);
    this.emAndamento = (async () => {
      try {
        const lista = await firstValueFrom(this.http.get<Categoria[]>(`${API_URL}/categorias`));
        this.publicar(lista);
        this._carregada.set(true);
      } catch (error) {
        this._erro.set(traduzirErro(error).message);
      } finally {
        this._carregando.set(false);
        this.emAndamento = null;
      }
    })();
    return this.emAndamento;
  }

  /** Consulta uma categoria pelo slug. Retorna `null` quando ela não existe (404). */
  async buscarPorSlug(slug: string): Promise<Categoria | null> {
    try {
      return await firstValueFrom(
        this.http.get<Categoria>(`${API_URL}/categorias/slug/${encodeURIComponent(slug)}`),
      );
    } catch (error) {
      const erro = traduzirErro(error);
      if (erro.status === 404) return null;
      throw erro;
    }
  }

  async criar(dados: DadosCategoria): Promise<Categoria> {
    try {
      const criada = await firstValueFrom(
        this.http.post<Categoria>(`${API_URL}/categorias`, dados, {
          headers: this.auth.cabecalhosAutenticados(),
        }),
      );
      this.publicar([...this._categorias(), criada]);
      return criada;
    } catch (error) {
      throw traduzirErro(error);
    }
  }

  async atualizar(id: string, dados: Partial<DadosCategoria>): Promise<Categoria> {
    try {
      const atualizada = await firstValueFrom(
        this.http.patch<Categoria>(`${API_URL}/categorias/${encodeURIComponent(id)}`, dados, {
          headers: this.auth.cabecalhosAutenticados(),
        }),
      );
      this.publicar(this._categorias().map((item) => (item.id === id ? atualizada : item)));
      this.dados.atualizarCategoriaNasTecnologias(atualizada);
      return atualizada;
    } catch (error) {
      throw traduzirErro(error);
    }
  }

  async excluir(id: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${API_URL}/categorias/${encodeURIComponent(id)}`, {
          headers: this.auth.cabecalhosAutenticados(),
        }),
      );
      this.publicar(this._categorias().filter((item) => item.id !== id));
    } catch (error) {
      throw traduzirErro(error);
    }
  }

  private publicar(lista: Categoria[]): void {
    const ordenada = ordenar(lista);
    this._categorias.set(ordenada);
    this.dados.sincronizarCategorias(ordenada);
  }
}
