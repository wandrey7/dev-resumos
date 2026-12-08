import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { Favorito } from '../models/models';
import { API_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class FavoritosService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly endpoint = `${API_URL}/favoritos`;

  private readonly _favoritos = signal<Favorito[]>([]);
  readonly favoritos = this._favoritos.asReadonly();
  readonly total = computed(() => this._favoritos().length);

  /** Evita repetir a carga inicial a cada navegação/página que usa a estrela. */
  private jaCarregou = false;

  /** Carrega uma vez os favoritos da sessão atual; 401 leva ao login. */
  carregar(): void {
    if (this.jaCarregou) return;
    this.jaCarregou = true;
    this.listar().subscribe({
      error: () => {
        this.jaCarregou = false;
      },
    });
  }

  /** Zera o estado ao sair da conta. */
  limpar(): void {
    this.jaCarregou = false;
    this._favoritos.set([]);
  }

  listar(): Observable<Favorito[]> {
    return this.http.get<Favorito[]>(this.endpoint).pipe(
      tap((favoritos) => {
        this._favoritos.set(favoritos);
        this.jaCarregou = true;
      }),
      catchError((erro: unknown) => this.tratarErro(erro)),
    );
  }

  favoritar(conteudoId: string): Observable<Favorito> {
    return this.http
      .post<Favorito>(`${this.endpoint}/${encodeURIComponent(conteudoId)}`, {})
      .pipe(
        tap((favorito) => {
          this._favoritos.update((atuais) =>
            atuais.some((item) => item.conteudoId === favorito.conteudoId)
              ? atuais
              : [favorito, ...atuais],
          );
        }),
        catchError((erro: unknown) => this.tratarErro(erro)),
      );
  }

  remover(conteudoId: string): Observable<{ mensagem: string }> {
    return this.http
      .delete<{ mensagem: string }>(
        `${this.endpoint}/${encodeURIComponent(conteudoId)}`,
      )
      .pipe(
        tap(() => {
          this._favoritos.update((atuais) =>
            atuais.filter((item) => item.conteudoId !== conteudoId),
          );
        }),
        catchError((erro: unknown) => this.tratarErro(erro)),
      );
  }

  ehFavorito(conteudoId: string): boolean {
    return this._favoritos().some((item) => item.conteudoId === conteudoId);
  }

  /** Sessão ausente/expirada: manda a pessoa para o login e propaga o erro. */
  private tratarErro(erro: unknown): Observable<never> {
    if (erro instanceof HttpErrorResponse && erro.status === 401) {
      void this.router.navigate(['/login']);
    }
    return throwError(() => erro);
  }
}
