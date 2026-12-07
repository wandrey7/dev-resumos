import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MIN_CARACTERES_BUSCA, PesquisaService, termoValido } from './pesquisa.service';
import { API_URL } from './api-url';

describe('PesquisaService', () => {
  let service: PesquisaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PesquisaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requires at least two non-padding characters', () => {
    expect(MIN_CARACTERES_BUSCA).toBe(2);
    expect(termoValido(' a ')).toBe(false);
    expect(termoValido('  ja  ')).toBe(true);
  });

  it('queries the API and returns its grouped real identifiers', () => {
    const response = {
      termo: 'ordenacao',
      total: 3,
      grupos: [
        {
          tipo: 'tecnologia' as const,
          tecnologiaId: 'pg-technology-id',
          nome: 'Java',
          slug: 'java',
          assuntos: [
            {
              tipo: 'conteudo' as const,
              conteudoId: 'pg-content-id',
              titulo: 'Ordenação',
              slug: 'ordenacao',
              topicos: [
                {
                  tipo: 'exemplo' as const,
                  exemploId: 'pg-example-id',
                  titulo: 'Ordenação com Collections',
                },
              ],
            },
          ],
        },
      ],
    };

    service.buscar(' ordenacao ').subscribe((result) => expect(result).toEqual(response));
    const request = http.expectOne(
      (req) => req.url === `${API_URL}/pesquisa` && req.params.get('q') === 'ordenacao',
    );
    expect(request.request.method).toBe('GET');
    request.flush(response);
  });

  it('propagates API errors to the caller', () => {
    let receivedError: unknown;
    service.buscar('java').subscribe({ error: (error) => (receivedError = error) });
    http.expectOne(`${API_URL}/pesquisa?q=java`).flush('Indisponível', {
      status: 503,
      statusText: 'Service Unavailable',
    });
    expect(receivedError).toBeTruthy();
  });
});
