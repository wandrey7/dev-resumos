import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PesquisaComponent } from './pesquisa.component';
import { API_URL } from '../../core/services/api-url';
import { FavoritosService } from '../../core/services/favoritos.service';

const response = {
  termo: 'ArrayList',
  total: 4,
  grupos: [
    {
      tipo: 'tecnologia' as const,
      tecnologiaId: 'pg-java-id',
      nome: 'Java',
      slug: 'java',
      assuntos: [
        {
          tipo: 'conteudo' as const,
          conteudoId: 'pg-arraylist-id',
          titulo: 'ArrayList',
          slug: 'arraylist',
          topicos: [
            {
              tipo: 'exemplo' as const,
              exemploId: 'pg-example-1',
              titulo: 'Adicionando elementos',
            },
            {
              tipo: 'exemplo' as const,
              exemploId: 'pg-example-2',
              titulo: 'Removendo elementos',
            },
            {
              tipo: 'exemplo' as const,
              exemploId: 'pg-example-3',
              titulo: 'Criando um ArrayList',
            },
          ],
        },
      ],
    },
  ],
};

const esperarDebounce = () => new Promise((resolve) => setTimeout(resolve, 220));

describe('PesquisaComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'pesquisa', component: PesquisaComponent }]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  const tela = () => harness.routeNativeElement as HTMLElement;

  it('sem termo, mostra o estado inicial', async () => {
    await harness.navigateByUrl('/pesquisa', PesquisaComponent);
    expect(tela().textContent).toContain('O que você quer consultar?');
    http.expectNone(`${API_URL}/pesquisa`);
  });

  it('com 1 caractere, pede o mínimo de 2 e não chama a API', async () => {
    await harness.navigateByUrl('/pesquisa?q=a', PesquisaComponent);
    expect(tela().textContent).toContain('pelo menos 2 caracteres');
    http.expectNone(`${API_URL}/pesquisa`);
  });

  it('mostra carregamento, consulta a API e renderiza a árvore com IDs reais', async () => {
    await harness.navigateByUrl('/pesquisa?q=ArrayList', PesquisaComponent);
    expect(tela().querySelector('.pesquisa-spinner')).not.toBeNull();

    await esperarDebounce();
    const request = http.expectOne(`${API_URL}/pesquisa?q=ArrayList`);
    expect(request.request.method).toBe('GET');
    request.flush(response);
    harness.detectChanges();

    expect(tela().querySelector('.pesquisa-spinner')).toBeNull();
    expect(tela().querySelector('h1')?.textContent).toContain('Pesquisar: ArrayList');
    expect(tela().textContent).toContain('Resultados:');
    expect(tela().textContent).toContain('4 resultados');
    expect((tela().querySelector('#campo-pesquisa') as HTMLInputElement).value).toBe('ArrayList');
    expect(tela().querySelectorAll('.arvore-topico-link')).toHaveLength(3);
    expect(tela().querySelector('.arvore-assunto-link')?.getAttribute('href')).toBe(
      '/tecnologia/java#arraylist',
    );
    expect(TestBed.inject(Router).url).toBe('/pesquisa?q=ArrayList');
  });

  it('preserva a navegação ao fragmento do conteúdo', async () => {
    await harness.navigateByUrl('/pesquisa?q=ordenacao', PesquisaComponent);
    await esperarDebounce();
    const ordenacaoResponse = {
      ...response,
      termo: 'ordenacao',
      grupos: [
        {
          ...response.grupos[0],
          assuntos: [
            {
              ...response.grupos[0].assuntos[0],
              titulo: 'Ordenação',
              slug: 'ordenacao',
            },
          ],
        },
      ],
    };
    http.expectOne(`${API_URL}/pesquisa?q=ordenacao`).flush(ordenacaoResponse);
    harness.detectChanges();

    const link = tela().querySelector('.arvore-assunto-link') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/tecnologia/java#ordenacao');
    expect(link.textContent?.trim()).toBe('Ordenação');
  });

  it('mostra o estado vazio para uma resposta sem resultados', async () => {    await harness.navigateByUrl('/pesquisa?q=zz', PesquisaComponent);
    await esperarDebounce();
    http.expectOne(`${API_URL}/pesquisa?q=zz`).flush({
      termo: 'zz',
      total: 0,
      grupos: [],
    });
    harness.detectChanges();

    expect(tela().textContent).toContain("Nenhum resultado para 'zz'");
    expect(tela().querySelector('a[href="/categorias"]')).not.toBeNull();
  });

  it('exibe erros da API e descarta uma consulta anterior ao mudar o termo', async () => {
    await harness.navigateByUrl('/pesquisa?q=java', PesquisaComponent);
    await esperarDebounce();
    const antiga = http.expectOne(`${API_URL}/pesquisa?q=java`);

    await harness.navigateByUrl('/pesquisa?q=sql', PesquisaComponent);
    expect(antiga.cancelled).toBe(true);
    await esperarDebounce();
    http
      .expectOne(`${API_URL}/pesquisa?q=sql`)
      .flush(
        { message: 'Serviço de pesquisa indisponível.' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    harness.detectChanges();

    expect(tela().textContent).toContain('Não foi possível realizar a pesquisa.');
    expect(tela().textContent).toContain('Serviço de pesquisa indisponível.');
  });

  it('favorita um assunto encontrado pela pesquisa', async () => {
    TestBed.inject(FavoritosService).listar().subscribe();
    http.expectOne(`${API_URL}/favoritos`).flush([]);

    await harness.navigateByUrl('/pesquisa?q=ArrayList', PesquisaComponent);
    await esperarDebounce();
    http.expectOne(`${API_URL}/pesquisa?q=ArrayList`).flush(response);
    harness.detectChanges();

    const estrela = tela().querySelector('.btn-favorito-mini') as HTMLButtonElement;
    expect(estrela.getAttribute('aria-pressed')).toBe('false');

    estrela.click();
    const req = http.expectOne(`${API_URL}/favoritos/pg-arraylist-id`);
    expect(req.request.method).toBe('POST');
    req.flush({
      id: 'fav-1',
      usuarioId: 'usr-1',
      conteudoId: 'pg-arraylist-id',
      criadoEm: '2026-01-01T00:00:00.000Z',
      conteudo: {
        id: 'pg-arraylist-id',
        tecnologiaId: 'pg-java-id',
        titulo: 'ArrayList',
        slug: 'arraylist',
        texto: 'Lista dinâmica.',
        ordem: 1,
        tecnologia: {
          id: 'pg-java-id',
          nome: 'Java',
          slug: 'java',
          descricao: 'Linguagem orientada a objetos.',
        },
      },
    });
    harness.detectChanges();

    expect(estrela.getAttribute('aria-pressed')).toBe('true');
  });
});
