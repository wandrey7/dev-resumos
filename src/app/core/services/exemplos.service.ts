import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { DadosExemploCodigo, ExemploCodigo } from '../models/models';
import { API_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class ExemplosService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_URL}/exemplos`;

  listar(): Observable<ExemploCodigo[]> {
    return this.http.get<ExemploCodigo[]>(this.endpoint);
  }

  buscarPorId(id: string): Observable<ExemploCodigo> {
    return this.http.get<ExemploCodigo>(`${this.endpoint}/${encodeURIComponent(id)}`);
  }

  criar(dados: DadosExemploCodigo, headers: HttpHeaders): Observable<ExemploCodigo> {
    return this.http.post<ExemploCodigo>(this.endpoint, dados, { headers });
  }

  atualizar(
    id: string,
    dados: Partial<DadosExemploCodigo>,
    headers: HttpHeaders,
  ): Observable<ExemploCodigo> {
    return this.http.patch<ExemploCodigo>(`${this.endpoint}/${encodeURIComponent(id)}`, dados, {
      headers,
    });
  }

  excluir(id: string, headers: HttpHeaders): Observable<{ mensagem: string }> {
    return this.http.delete<{ mensagem: string }>(`${this.endpoint}/${encodeURIComponent(id)}`, {
      headers,
    });
  }
}
