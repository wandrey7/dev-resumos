import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ResultadoPesquisa } from '../models/models';
import { API_URL } from './api-url';

export const MIN_CARACTERES_BUSCA = 2;

export function termoValido(termo: string): boolean {
  return termo.trim().length >= MIN_CARACTERES_BUSCA;
}

@Injectable({ providedIn: 'root' })
export class PesquisaService {
  private readonly http = inject(HttpClient);

  buscar(termo: string): Observable<ResultadoPesquisa> {
    return this.http.get<ResultadoPesquisa>(`${API_URL}/pesquisa`, {
      params: { q: termo.trim() },
    });
  }
}
