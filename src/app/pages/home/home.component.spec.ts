import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DadosService } from '../../core/services/dados.service';
import {
  categoriaApi,
  responderListaDeCategorias,
  urlCategoriaPorSlug,
} from '../../core/testing/categorias-api.testing';
import { CategoriasComponent } from '../categorias/categorias.component';
import { TecnologiaComponent } from '../tecnologia/tecnologia.component';
import { HomeComponent } from './home.component';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: '<a routerLink="/">Início</a>',
})
class PesquisaStubComponent {}

describe('HomeComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  /** Abre a Home e responde a listagem de categorias que ela pede à API. */
  async function abrirHome(): Promise<void> {
    await harness.navigateByUrl('/', HomeComponent);
    responderListaDeCategorias(http);
    await atualizar();
  }

  /** Deixa as promises do serviço (firstValueFrom/async) terminarem e redesenha. */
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

  it('mantém tecnologias recentes acessíveis por categoria, sem exibir a seção de recentes', async () => {
    await abrirHome();
    const pagina = harness.routeNativeElement as HTMLElement;
    expect(pagina.textContent).not.toContain('Adicionadas recentemente');
    expect(pagina.textContent).toContain('Tecnologias populares');

    const categoriaWeb = pagina.querySelector('.section-categorias-preview a[href="/categorias/web"]') as HTMLAnchorElement;
    expect(categoriaWeb).toBeTruthy();
    categoriaWeb.click();
    await harness.fixture.whenStable();
    http.expectOne(urlCategoriaPorSlug('web')).flush(categoriaApi('web'));
    await atualizar();

    const html = harness.routeNativeElement?.querySelector('a[href="/tecnologia/html"]') as HTMLAnchorElement;
    expect(html).toBeTruthy();
    html.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/tecnologia/html');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('HTML');
  });

  it('exibe todas as tecnologias na página inicial, agrupadas pela categoria', async () => {
    await abrirHome();
    const pagina = harness.routeNativeElement as HTMLElement;
    const dados = TestBed.inject(DadosService);

    for (const categoria of dados.getCategorias()) {
      const grupo = pagina.querySelector(`[data-categoria="${categoria.slug}"]`);
      const tecnologias = dados.getTecnologiasByCategoria(categoria);
      if (!tecnologias.length) {
        // Categorias da API sem tecnologias não ganham grupo na página.
        expect(grupo).toBeNull();
        continue;
      }
      expect(grupo?.querySelectorAll('app-card-tecnologia')).toHaveLength(tecnologias.length);
      for (const tecnologia of tecnologias) {
        expect(grupo?.querySelector(`a[href="/tecnologia/${tecnologia.slug}"]`)).not.toBeNull();
      }
    }

    dados.salvarTecnologia({ nome: 'Exemplo', categoriaId: 'c-web', popular: false, recente: false });
    harness.detectChanges();
    expect(pagina.querySelector('[data-categoria="web"] a[href="/tecnologia/exemplo"]')).not.toBeNull();
  });

  it('mostra as tecnologias e categorias na página inicial', async () => {
    await abrirHome();

    const pagina = harness.routeNativeElement as HTMLElement;
    expect(pagina.querySelector('h1')?.textContent).toContain('Consulte uma tecnologia');
    expect(pagina.textContent).toContain('Tecnologias populares');
    expect(pagina.textContent).toContain('Linguagens');
  });

  it('envia a busca da página inicial para os resultados', async () => {
    await abrirHome();
    const pagina = harness.routeNativeElement as HTMLElement;

    const campo = pagina.querySelector('.hero-search-input') as HTMLInputElement;
    campo.value = 'Java';
    campo.dispatchEvent(new Event('input'));
    pagina.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/pesquisa?q=Java');
  });
});
