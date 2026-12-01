import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DadosService } from '../../core/services/dados.service';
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

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: HomeComponent },
          { path: 'pesquisa', component: PesquisaStubComponent },
          { path: 'categorias/:slug', component: CategoriasComponent },
          { path: 'tecnologia/:slug', component: TecnologiaComponent },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('mantém tecnologias recentes acessíveis por categoria, sem exibir a seção de recentes', async () => {
    await harness.navigateByUrl('/', HomeComponent);
    const pagina = harness.routeNativeElement as HTMLElement;
    expect(pagina.textContent).not.toContain('Adicionadas recentemente');
    expect(pagina.textContent).toContain('Tecnologias populares');

    const categoriaWeb = pagina.querySelector('.section-categorias-preview a[href="/categorias/web"]') as HTMLAnchorElement;
    expect(categoriaWeb).toBeTruthy();
    categoriaWeb.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const html = harness.routeNativeElement?.querySelector('a[href="/tecnologia/html"]') as HTMLAnchorElement;
    expect(html).toBeTruthy();
    html.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/tecnologia/html');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('HTML');
  });

  it('exibe todas as tecnologias na página inicial, agrupadas pela categoria', async () => {
    await harness.navigateByUrl('/', HomeComponent);
    const pagina = harness.routeNativeElement as HTMLElement;
    const dados = TestBed.inject(DadosService);

    for (const categoria of dados.getCategorias()) {
      const grupo = pagina.querySelector(`[data-categoria="${categoria.slug}"]`);
      const tecnologias = dados.getTecnologiasByCategoriaId(categoria.id);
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
    await harness.navigateByUrl('/', HomeComponent);

    const pagina = harness.routeNativeElement as HTMLElement;
    expect(pagina.querySelector('h1')?.textContent).toContain('Consulte uma tecnologia');
    expect(pagina.textContent).toContain('Tecnologias populares');
    expect(pagina.textContent).toContain('Linguagens');
  });

  it('envia a busca da página inicial para os resultados', async () => {
    await harness.navigateByUrl('/', HomeComponent);
    const pagina = harness.routeNativeElement as HTMLElement;

    const campo = pagina.querySelector('.hero-search-input') as HTMLInputElement;
    campo.value = 'Java';
    campo.dispatchEvent(new Event('input'));
    pagina.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/pesquisa?q=Java');
  });
});
