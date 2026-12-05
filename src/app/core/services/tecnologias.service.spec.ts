import { provideHttpClient } from '@angular/common/http';
import { HttpHeaders } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { DadosTecnologia, TecnologiaComCategoria } from '../models/models';
import { API_URL } from './api-url';
import { TecnologiasService } from './tecnologias.service';

const TECNOLOGIA: TecnologiaComCategoria = {
  id: 'tec-ts',
  nome: 'TypeScript',
  slug: 'typescript',
  descricao: 'JavaScript com tipos.',
  categoriaId: 'cat-1',
  categoriaNome: 'Linguagens',
  categoria: {
    id: 'cat-1',
    nome: 'Linguagens',
    slug: 'linguagens',
    descricao: 'Linguagens de programação.',
  },
  popular: false,
  recente: true,
};

describe('TecnologiasService', () => {
  let service: TecnologiasService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TecnologiasService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists technologies and maps the category name for existing consumers', async () => {
    const resultado = firstValueFrom(service.listar());
    http.expectOne(`${API_URL}/tecnologias`).flush([TECNOLOGIA]);

    await expect(resultado).resolves.toEqual([
      expect.objectContaining({ categoriaNome: 'Linguagens' }),
    ]);
  });

  it('sends authenticated create, update, and delete requests', async () => {
    const headers = new HttpHeaders({
      Authorization: 'Bearer admin-token',
    });
    const dados: DadosTecnologia = {
      nome: 'TypeScript',
      descricao: 'JavaScript com tipos.',
      categoriaId: 'cat-1',
    };

    const criacao = firstValueFrom(service.criar(dados, headers));
    const requisicaoCriacao = http.expectOne(`${API_URL}/tecnologias`);
    expect(requisicaoCriacao.request.method).toBe('POST');
    expect(requisicaoCriacao.request.headers.get('Authorization')).toBe('Bearer admin-token');
    requisicaoCriacao.flush(TECNOLOGIA);
    await expect(criacao).resolves.toEqual(
      expect.objectContaining({ categoriaNome: 'Linguagens' }),
    );

    const atualizacao = firstValueFrom(
      service.atualizar('tec-ts', { nome: 'TypeScript 6' }, headers),
    );
    const requisicaoAtualizacao = http.expectOne(`${API_URL}/tecnologias/tec-ts`);
    expect(requisicaoAtualizacao.request.method).toBe('PATCH');
    expect(requisicaoAtualizacao.request.headers.get('Authorization')).toBe('Bearer admin-token');
    requisicaoAtualizacao.flush(TECNOLOGIA);
    await expect(atualizacao).resolves.toEqual(
      expect.objectContaining({ categoriaNome: 'Linguagens' }),
    );

    const exclusao = firstValueFrom(service.excluir('tec-ts', headers));
    const requisicaoExclusao = http.expectOne(`${API_URL}/tecnologias/tec-ts`);
    expect(requisicaoExclusao.request.method).toBe('DELETE');
    expect(requisicaoExclusao.request.headers.get('Authorization')).toBe('Bearer admin-token');
    requisicaoExclusao.flush({ mensagem: 'Tecnologia excluída com sucesso.' });
    await expect(exclusao).resolves.toEqual({
      mensagem: 'Tecnologia excluída com sucesso.',
    });
  });
});
