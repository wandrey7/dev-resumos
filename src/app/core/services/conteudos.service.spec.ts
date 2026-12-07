import { provideHttpClient } from '@angular/common/http';
import { HttpHeaders } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ConteudosService } from './conteudos.service';
import { API_URL } from './api-url';

describe('ConteudosService', () => {
  let service: ConteudosService;
  let http: HttpTestingController;
  const headers = new HttpHeaders({ Authorization: 'Bearer test-token' });
  const conteudo = {
    id: 'real-content-id',
    tecnologiaId: 'real-technology-id',
    titulo: 'Título',
    slug: 'titulo',
    texto: 'Texto',
    ordem: 0,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ConteudosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists and loads a content item by its API ID', () => {
    service.listar().subscribe((items) => expect(items).toEqual([conteudo]));
    http.expectOne(`${API_URL}/conteudos`).flush([conteudo]);

    service.buscarPorId(conteudo.id).subscribe((item) => expect(item).toEqual(conteudo));
    http.expectOne(`${API_URL}/conteudos/${conteudo.id}`).flush(conteudo);
  });

  it('creates, updates, and deletes through the API with admin headers', () => {
    const payload = {
      tecnologiaId: conteudo.tecnologiaId,
      titulo: conteudo.titulo,
      texto: conteudo.texto,
      ordem: 0,
    };

    service.criar(payload, headers).subscribe((item) => expect(item).toEqual(conteudo));
    const create = http.expectOne(`${API_URL}/conteudos`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(payload);
    expect(create.request.headers.get('Authorization')).toBe('Bearer test-token');
    create.flush(conteudo);

    service
      .atualizar(conteudo.id, { titulo: 'Alterado' }, headers)
      .subscribe((item) => expect(item).toEqual(conteudo));
    const update = http.expectOne(`${API_URL}/conteudos/${conteudo.id}`);
    expect(update.request.method).toBe('PATCH');
    update.flush(conteudo);

    service
      .excluir(conteudo.id, headers)
      .subscribe((result) => expect(result.mensagem).toContain('excluído'));
    const remove = http.expectOne(`${API_URL}/conteudos/${conteudo.id}`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush({ mensagem: 'Conteúdo excluído com sucesso.' });
  });

  it('propagates HTTP errors', () => {
    let receivedError: unknown;
    service.listar().subscribe({ error: (error) => (receivedError = error) });
    http.expectOne(`${API_URL}/conteudos`).flush('Indisponível', {
      status: 503,
      statusText: 'Service Unavailable',
    });
    expect(receivedError).toBeTruthy();
  });
});
