import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ExemplosService } from './exemplos.service';
import { API_URL } from './api-url';

describe('ExemplosService', () => {
  let service: ExemplosService;
  let http: HttpTestingController;
  const headers = new HttpHeaders({ Authorization: 'Bearer test-token' });
  const exemplo = {
    id: 'real-example-id',
    conteudoId: 'real-content-id',
    titulo: 'Exemplo',
    linguagem: 'typescript',
    codigo: 'const x = 1;',
    explicacao: null,
    ordem: 0,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ExemplosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists and loads an example by its API ID', () => {
    service.listar().subscribe((items) => expect(items).toEqual([exemplo]));
    http.expectOne(`${API_URL}/exemplos`).flush([exemplo]);

    service.buscarPorId(exemplo.id).subscribe((item) => expect(item).toEqual(exemplo));
    http.expectOne(`${API_URL}/exemplos/${exemplo.id}`).flush(exemplo);
  });

  it('creates, updates, and deletes through the API with admin headers', () => {
    const payload = {
      conteudoId: exemplo.conteudoId,
      titulo: exemplo.titulo,
      linguagem: exemplo.linguagem,
      codigo: exemplo.codigo,
      ordem: exemplo.ordem,
    };

    service.criar(payload, headers).subscribe((item) => expect(item).toEqual(exemplo));
    const create = http.expectOne(`${API_URL}/exemplos`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(payload);
    create.flush(exemplo);

    service
      .atualizar(exemplo.id, { ordem: 2 }, headers)
      .subscribe((item) => expect(item).toEqual(exemplo));
    const update = http.expectOne(`${API_URL}/exemplos/${exemplo.id}`);
    expect(update.request.method).toBe('PATCH');
    update.flush(exemplo);

    service
      .excluir(exemplo.id, headers)
      .subscribe((result) => expect(result.mensagem).toContain('excluído'));
    const remove = http.expectOne(`${API_URL}/exemplos/${exemplo.id}`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush({ mensagem: 'Exemplo excluído com sucesso.' });
  });

  it('propagates HTTP errors', () => {
    let receivedError: unknown;
    service.listar().subscribe({ error: (error) => (receivedError = error) });
    http.expectOne(`${API_URL}/exemplos`).flush('Indisponível', {
      status: 503,
      statusText: 'Service Unavailable',
    });
    expect(receivedError).toBeTruthy();
  });
});
