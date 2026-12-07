import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Conteudo, DadosConteudo } from '../models/models';
import { API_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class ConteudosService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_URL}/conteudos`;

  listar(): Observable<Conteudo[]> {
    return this.http.get<Conteudo[]>(this.endpoint);
  }

  buscarPorId(id: string): Observable<Conteudo> {
    return this.http.get<Conteudo>(`${this.endpoint}/${encodeURIComponent(id)}`);
  }

  criar(dados: DadosConteudo): Observable<Conteudo> {
    return this.http.post<Conteudo>(this.endpoint, dados);
  }

  atualizar(id: string, dados: Partial<DadosConteudo>): Observable<Conteudo> {
    return this.http.patch<Conteudo>(`${this.endpoint}/${encodeURIComponent(id)}`, dados);
  }

  excluir(id: string): Observable<{ mensagem: string }> {
    return this.http.delete<{ mensagem: string }>(
      `${this.endpoint}/${encodeURIComponent(id)}`,
    );
  }
}
