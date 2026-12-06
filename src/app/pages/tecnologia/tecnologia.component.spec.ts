import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withInMemoryScrolling } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { DadosService } from '../../core/services/dados.service';
import { HomeComponent } from '../home/home.component';
import { TecnologiaComponent } from './tecnologia.component';

describe('TecnologiaComponent', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes, withInMemoryScrolling({ anchorScrolling: 'enabled' })),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('abre um cartão popular e mostra os assuntos e exemplos da tecnologia', async () => {
    await harness.navigateByUrl('/', HomeComponent);
    const link = harness.routeNativeElement?.querySelector('a[href="/tecnologia/java"]') as HTMLAnchorElement;
    expect(link).toBeTruthy();
    link.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/tecnologia/java');
    const pagina = harness.routeNativeElement as HTMLElement;
    expect(pagina.querySelector('h1')?.textContent).toBe('Java');
    expect(pagina.querySelector('article h3')?.textContent).toBe('Classe e método principal');
    expect(pagina.querySelector('article code')?.textContent).toContain('public static void main');
    expect(pagina.querySelector('#arraylist')?.textContent).toContain('Criando um ArrayList');
    expect(pagina.querySelector('#arraylist code')?.textContent).toContain('ArrayList<String>');
    expect(pagina.textContent).not.toContain('INNER JOIN');
  });

  it('mostra o assunto indicado pela âncora e acompanha alterações dos dados e da rota', async () => {
    await harness.navigateByUrl('/tecnologia/java#ordenacao', TecnologiaComponent);
    expect(TestBed.inject(Router).url).toBe('/tecnologia/java#ordenacao');
    expect(harness.routeNativeElement?.querySelector('#ordenacao')?.textContent).toContain('Collections.sort');

    const dados = TestBed.inject(DadosService);
    dados.excluirConteudo('c-java-arraylist');
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('#arraylist')).toBeNull();

    await harness.navigateByUrl('/tecnologia/html', TecnologiaComponent);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('HTML');
    expect(harness.routeNativeElement?.querySelector('#formularios code')?.textContent).toContain('<input');
    expect(harness.routeNativeElement?.querySelector('#formularios code input')).toBeNull();
  });

  it('informa quando a tecnologia não existe ou ainda não tem conteúdo', async () => {
    await harness.navigateByUrl('/tecnologia/inexistente', TecnologiaComponent);
    expect(harness.routeNativeElement?.textContent).toContain('Tecnologia não encontrada');

    const dados = TestBed.inject(DadosService);
    for (const conteudo of dados.getConteudosByTecnologiaId('t-html')) {
      dados.excluirConteudo(conteudo.id);
    }
    await harness.navigateByUrl('/tecnologia/html', TecnologiaComponent);
    expect(harness.routeNativeElement?.textContent).toContain('Ainda não há resumos cadastrados');
  });

  it('abre uma linguagem adicionada com seu guia introdutório', async () => {
    await harness.navigateByUrl('/tecnologia/go', TecnologiaComponent);
    const pagina = harness.routeNativeElement as HTMLElement;
    expect(pagina.querySelector('h1')?.textContent).toBe('Go');
    expect(pagina.querySelector('article h3')?.textContent).toBe('Pacote e função principal');
    expect(pagina.querySelector('article code')?.textContent).toContain('func main()');
  });
});
