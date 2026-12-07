import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  DadosTecnologia,
  Tecnologia,
  TecnologiaComCategoria,
  TecnologiaDetalhada,
} from '../models/models';
import { API_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class TecnologiasService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_URL}/tecnologias`;

  listar(): Observable<Tecnologia[]> {
    return this.http
      .get<TecnologiaComCategoria[]>(this.endpoint)
      .pipe(map((tecnologias) => tecnologias.map((item) => this.adaptar(item))));
  }

  listarPopulares(): Observable<Tecnologia[]> {
    return this.http
      .get<TecnologiaComCategoria[]>(`${this.endpoint}/populares`)
      .pipe(map((tecnologias) => tecnologias.map((item) => this.adaptar(item))));
  }

  listarRecentes(): Observable<Tecnologia[]> {
    return this.http
      .get<TecnologiaComCategoria[]>(`${this.endpoint}/recentes`)
      .pipe(map((tecnologias) => tecnologias.map((item) => this.adaptar(item))));
  }

  buscarPorId(id: string): Observable<TecnologiaDetalhada> {
    return this.http.get<TecnologiaDetalhada>(`${this.endpoint}/${encodeURIComponent(id)}`);
  }

  buscarPorSlug(slug: string): Observable<TecnologiaDetalhada> {
    return this.http.get<TecnologiaDetalhada>(`${this.endpoint}/slug/${encodeURIComponent(slug)}`);
  }

  criar(dados: DadosTecnologia, headers: HttpHeaders): Observable<Tecnologia> {
    return this.http
      .post<TecnologiaComCategoria>(this.endpoint, dados, {
        headers,
      })
      .pipe(map((tecnologia) => this.adaptar(tecnologia)));
  }

  atualizar(
    id: string,
    dados: Partial<DadosTecnologia>,
    headers: HttpHeaders,
  ): Observable<Tecnologia> {
    return this.http
      .patch<TecnologiaComCategoria>(`${this.endpoint}/${encodeURIComponent(id)}`, dados, {
        headers,
      })
      .pipe(map((tecnologia) => this.adaptar(tecnologia)));
  }

  excluir(id: string, headers: HttpHeaders): Observable<{ mensagem: string }> {
    return this.http.delete<{ mensagem: string }>(`${this.endpoint}/${encodeURIComponent(id)}`, {
      headers,
    });
  }

  private adaptar(tecnologia: TecnologiaComCategoria): Tecnologia {
    const { categoria, ...dados } = tecnologia;
    return { ...dados, categoriaNome: categoria.nome };
  }
}
