import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TecnologiaComCategoria, TecnologiaDetalhada } from '../../core/models/models';
import { API_URL } from '../../core/services/api-url';
import { DadosService } from '../../core/services/dados.service';
import {
  categoriaApi,
  responderListaDeCategorias,
  urlCategoriaPorSlug,
} from '../../core/testing/categorias-api.testing';
import { CategoriasComponent } from '../categorias/categorias.component';
import { TecnologiaComponent } from '../tecnologia/tecnologia.component';
import { HomeComponent } from './home.component';

const TECNOLOGIA_POPULAR: TecnologiaComCategoria = {
  id: 'tec-java',
  nome: 'Java',
  slug: 'java',
  descricao: 'Linguagem orientada a objetos.',
  categoriaId: 'cat-1',
  categoria: {
    id: 'cat-1',
    nome: 'Linguagens',
    slug: 'linguagens',
    descricao: 'Linguagens de programação.',
  },
  popular: true,
  recente: false,
};

const TECNOLOGIA_RECENTE: TecnologiaComCategoria = {
  id: 'tec-html',
  nome: 'HTML',
  slug: 'html',
  descricao: 'Linguagem de marcação para estruturar páginas web.',
  categoriaId: 'cat-6',
  categoria: {
    id: 'cat-6',
    nome: 'Web',
    slug: 'web',
    descricao: 'Tecnologias para desenvolvimento web.',
  },
  popular: false,
  recente: true,
};

const TECNOLOGIA_HTML: TecnologiaDetalhada = {
  ...TECNOLOGIA_RECENTE,
  conteudos: [],
};

@Component({
  standalone: true,
  imports: [RouterLink],
  template: '<a routerLink="/">Início</a>',
})
class PesquisaStubComponent {}

describe('HomeComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  async function atualizar(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: '', component: HomeComponent },
          { path: 'pesquisa', component: PesquisaStubComponent },
          { path: 'categorias/:slug', component: CategoriasComponent },
          { path: 'tecnologia/:slug', component: TecnologiaComponent },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function carregarHome(): Promise<HTMLElement> {
    await harness.navigateByUrl('/', HomeComponent);
    http.expectOne(`${API_URL}/tecnologias/populares`).flush([TECNOLOGIA_POPULAR]);
    http.expectOne(`${API_URL}/tecnologias/recentes`).flush([TECNOLOGIA_RECENTE]);
    responderListaDeCategorias(http);
    await atualizar();
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  it('mantém a seção de tecnologias recentes da API acessível junto aos grupos de categoria', async () => {
    const pagina = await carregarHome();
    expect(pagina.textContent).toContain('Tecnologias recentes');
    expect(pagina.querySelector('[data-categoria="web"] a[href="/tecnologia/html"]')).not.toBeNull();
  });

  it('carrega populares e recentes da API sem quebrar a navegação por categoria', async () => {
    const pagina = await carregarHome();
    expect(pagina.textContent).toContain('Tecnologias populares');
    expect(pagina.textContent).toContain('Tecnologias recentes');
    expect(pagina.querySelector('a[href="/tecnologia/java"]')).not.toBeNull();
    expect(pagina.querySelector('a[href="/tecnologia/html"]')).not.toBeNull();

    const categoriaWeb = pagina.querySelector(
      '.section-categorias-preview a[href="/categorias/web"]',
    ) as HTMLAnchorElement;
    expect(categoriaWeb).toBeTruthy();
    categoriaWeb.click();
    await harness.fixture.whenStable();
    http.expectOne(urlCategoriaPorSlug('web')).flush(categoriaApi('web'));
    await atualizar();

    const html = harness.routeNativeElement?.querySelector(
      'a[href="/tecnologia/html"]',
    ) as HTMLAnchorElement;
    expect(html).toBeTruthy();
    html.click();
    await harness.fixture.whenStable();
    http.expectOne(`${API_URL}/tecnologias/slug/html`).flush(TECNOLOGIA_HTML);
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/tecnologia/html');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('HTML');
  });

  it('mostra carregamento e estados vazios para as duas listas da API', async () => {
    await harness.navigateByUrl('/', HomeComponent);
    expect(harness.routeNativeElement?.textContent).toContain('Carregando tecnologias populares');
    expect(harness.routeNativeElement?.textContent).toContain('Carregando tecnologias recentes');

    http.expectOne(`${API_URL}/tecnologias/populares`).flush([]);
    http.expectOne(`${API_URL}/tecnologias/recentes`).flush([]);
    responderListaDeCategorias(http);
    await atualizar();
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain(
      'Nenhuma tecnologia popular disponível',
    );
    expect(harness.routeNativeElement?.textContent).toContain(
      'Nenhuma tecnologia recente disponível',
    );
  });

  it('mostra erros de comunicação de forma independente para cada lista', async () => {
    await harness.navigateByUrl('/', HomeComponent);
    http
      .expectOne(`${API_URL}/tecnologias/populares`)
      .flush({}, { status: 503, statusText: 'Service Unavailable' });
    http
      .expectOne(`${API_URL}/tecnologias/recentes`)
      .flush({}, { status: 503, statusText: 'Service Unavailable' });
    responderListaDeCategorias(http);
    await atualizar();
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain(
      'Não foi possível carregar as tecnologias populares',
    );
    expect(harness.routeNativeElement?.textContent).toContain(
      'Não foi possível carregar as tecnologias recentes',
    );
  });

  it('exibe as tecnologias locais agrupadas sob categorias carregadas da API', async () => {
    const pagina = await carregarHome();
    const dados = TestBed.inject(DadosService);

    for (const categoria of dados.getCategorias()) {
      const grupo = pagina.querySelector(`[data-categoria="${categoria.slug}"]`);
      const tecnologias = dados.getTecnologiasByCategoria(categoria);
      if (!tecnologias.length) {
        expect(grupo).toBeNull();
        continue;
      }
      expect(grupo?.querySelectorAll('app-card-tecnologia')).toHaveLength(tecnologias.length);
      for (const tecnologia of tecnologias) {
        expect(grupo?.querySelector(`a[href="/tecnologia/${tecnologia.slug}"]`)).not.toBeNull();
      }
    }

    dados.salvarTecnologia({
      nome: 'Exemplo',
      categoriaId: 'c-web',
      popular: false,
      recente: false,
    });
    harness.detectChanges();
    expect(
      pagina.querySelector('[data-categoria="web"] a[href="/tecnologia/exemplo"]'),
    ).not.toBeNull();
  });

  it('mostra as tecnologias e categorias na página inicial', async () => {
    const pagina = await carregarHome();
    expect(pagina.querySelector('h1')?.textContent).toContain('Consulte uma tecnologia');
    expect(pagina.textContent).toContain('Linguagens');
  });

  it('envia a busca da página inicial para os resultados', async () => {
    const pagina = await carregarHome();
    const campo = pagina.querySelector('.hero-search-input') as HTMLInputElement;
    campo.value = 'Java';
    campo.dispatchEvent(new Event('input'));
    pagina
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/pesquisa?q=Java');
  });
});
