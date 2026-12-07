import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TecnologiaDetalhada } from '../../core/models/models';
import { API_URL } from '../../core/services/api-url';
import { routes } from '../../app.routes';
import { TecnologiaComponent } from './tecnologia.component';

const TECNOLOGIA: TecnologiaDetalhada = {
  id: 'tec-java',
  nome: 'Java',
  slug: 'java',
  descricao: 'Linguagem orientada a objetos.',
  resumo: 'Resumo de Java.',
  versao: '21',
  categoriaId: 'cat-linguagens',
  categoria: {
    id: 'cat-linguagens',
    nome: 'Linguagens',
    slug: 'linguagens',
    descricao: 'Linguagens de programação.',
  },
  popular: true,
  recente: false,
  conteudos: [
    {
      id: 'cnt-arraylist',
      tecnologiaId: 'tec-java',
      titulo: 'ArrayList',
      slug: 'arraylist',
      texto: 'Lista dinâmica da API de coleções.',
      ordem: 1,
      exemplos: [
        {
          id: 'ex-arraylist',
          conteudoId: 'cnt-arraylist',
          titulo: 'Criando um ArrayList',
          linguagem: 'java',
          codigo: 'ArrayList<String> nomes = new ArrayList<>();',
        },
      ],
    },
  ],
};

describe('TecnologiaComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes, withInMemoryScrolling({ anchorScrolling: 'enabled' })),
      ],
    });
    harness = await RouterTestingHarness.create();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the technology from its slug and renders its category, content, and examples', async () => {
    await harness.navigateByUrl('/tecnologia/java#arraylist', TecnologiaComponent);
    expect(harness.routeNativeElement?.textContent).toContain('Carregando tecnologia');

    const request = http.expectOne(`${API_URL}/tecnologias/slug/java`);
    expect(request.request.method).toBe('GET');
    request.flush(TECNOLOGIA);
    harness.detectChanges();

    const pagina = harness.routeNativeElement as HTMLElement;
    expect(pagina.querySelector('h1')?.textContent).toBe('Java');
    expect(pagina.textContent).toContain('Linguagens');
    expect(pagina.textContent).toContain('Versão: 21');
    expect(pagina.textContent).toContain('Resumo de Java.');
    expect(pagina.querySelector('.content-menu a')?.getAttribute('href')).toBe('#arraylist');
    expect(pagina.querySelector('#arraylist code')?.textContent).toContain('ArrayList<String>');
  });

  it('shows a not-found state for a missing technology', async () => {
    await harness.navigateByUrl('/tecnologia/inexistente', TecnologiaComponent);
    http
      .expectOne(`${API_URL}/tecnologias/slug/inexistente`)
      .flush(
        { message: 'A tecnologia selecionada não foi encontrada.' },
        { status: 404, statusText: 'Not Found' },
      );
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('Tecnologia não encontrada');
  });

  it('shows a communication error when the API is unavailable', async () => {
    await harness.navigateByUrl('/tecnologia/java', TecnologiaComponent);
    http
      .expectOne(`${API_URL}/tecnologias/slug/java`)
      .flush({}, { status: 503, statusText: 'Service Unavailable' });
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain(
      'Não foi possível carregar a tecnologia',
    );
  });

  it('shows an empty state when a technology has no content', async () => {
    await harness.navigateByUrl('/tecnologia/java', TecnologiaComponent);
    http.expectOne(`${API_URL}/tecnologias/slug/java`).flush({ ...TECNOLOGIA, conteudos: [] });
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('Ainda não há resumos cadastrados');
  });
});
