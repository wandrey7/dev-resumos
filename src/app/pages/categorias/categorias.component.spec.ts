import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TecnologiaComCategoria } from '../../core/models/models';
import { API_URL } from '../../core/services/api-url';
import {
  CATEGORIAS_API,
  URL_CATEGORIAS,
  categoriaApi,
  responderListaDeCategorias,
  urlCategoriaPorSlug,
} from '../../core/testing/categorias-api.testing';
import { CategoriasComponent } from './categorias.component';

const URL_TECNOLOGIAS = `${API_URL}/tecnologias`;

const TECNOLOGIAS_API: TecnologiaComCategoria[] = [
  {
    id: 'tec-java',
    nome: 'Java',
    slug: 'java',
    descricao: 'Linguagem orientada a objetos.',
    categoriaId: 'cat-1',
    categoria: categoriaApi('linguagens'),
    popular: true,
    recente: false,
  },
  {
    id: 'tec-c',
    nome: 'C',
    slug: 'c',
    descricao: 'Linguagem de baixo nível.',
    categoriaId: 'cat-1',
    categoria: categoriaApi('linguagens'),
    popular: false,
    recente: false,
  },
  {
    id: 'tec-html',
    nome: 'HTML',
    slug: 'html',
    descricao: 'Linguagem de marcação.',
    categoriaId: 'cat-6',
    categoria: categoriaApi('web'),
    popular: false,
    recente: true,
  },
];

describe('CategoriasComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'categorias', component: CategoriasComponent },
          { path: 'categorias/:slug', component: CategoriasComponent },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const tela = () => harness.routeNativeElement as HTMLElement;
  /** Deixa as promises do serviço (firstValueFrom/async) terminarem e redesenha. */
  async function atualizar(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  /** Responde a listagem de tecnologias usada para agrupar por categoria. */
  function responderTecnologias(lista: TecnologiaComCategoria[] = TECNOLOGIAS_API): void {
    http.match({ method: 'GET', url: URL_TECNOLOGIAS }).forEach((req) => req.flush(lista));
  }

  describe('lista (/categorias)', () => {
    it('mostra o estado de carregamento enquanto a API não responde', async () => {
      await harness.navigateByUrl('/categorias', CategoriasComponent);
      harness.detectChanges();

      expect(tela().textContent).toContain('Carregando categorias');
      expect(tela().querySelector('[role="status"]')).not.toBeNull();
      expect(tela().querySelectorAll('.card-categoria')).toHaveLength(0);
      responderListaDeCategorias(http);
      responderTecnologias();
    });

    it('lista as categorias vindas da API e quantas tecnologias pertencem a cada uma', async () => {
      await harness.navigateByUrl('/categorias', CategoriasComponent);
      responderListaDeCategorias(http);
      responderTecnologias();
      await atualizar();

      expect(tela().querySelectorAll('.card-categoria')).toHaveLength(CATEGORIAS_API.length);
      expect(tela().textContent).not.toContain('Carregando categorias');
      expect(tela().textContent).toContain('Banco de Dados');
      expect(tela().textContent).toContain('2 tecnologias');
    });

    it('informa quando ainda não há categorias', async () => {
      await harness.navigateByUrl('/categorias', CategoriasComponent);
      responderListaDeCategorias(http, []);
      responderTecnologias();
      await atualizar();

      expect(tela().textContent).toContain('Ainda não há categorias cadastradas.');
      expect(tela().querySelectorAll('.card-categoria')).toHaveLength(0);
    });

    it('avisa quando a contagem de tecnologias não pôde ser carregada', async () => {
      await harness.navigateByUrl('/categorias', CategoriasComponent);
      responderListaDeCategorias(http);
      http
        .expectOne(URL_TECNOLOGIAS)
        .flush({ message: 'fora do ar' }, { status: 503, statusText: 'Indisponível' });
      await atualizar();

      expect(tela().textContent).toContain('Não foi possível carregar a contagem de tecnologias');
      expect(tela().querySelectorAll('.card-categoria')).toHaveLength(CATEGORIAS_API.length);
    });

    it('mostra o erro e recarrega ao tentar novamente', async () => {
      await harness.navigateByUrl('/categorias', CategoriasComponent);
      http.expectOne(URL_CATEGORIAS).flush({ message: 'Servidor fora do ar.' }, { status: 503, statusText: 'Indisponível' });
      responderTecnologias();
      await atualizar();

      expect(tela().querySelector('[role="alert"]')?.textContent).toContain('Servidor fora do ar.');
      expect(tela().textContent).not.toContain('Ainda não há categorias cadastradas.');

      (tela().querySelector('button.btn-primary-sm') as HTMLButtonElement).click();
      await atualizar();
      expect(tela().textContent).toContain('Carregando categorias');

      responderListaDeCategorias(http);
      responderTecnologias();
      await atualizar();
      expect(tela().querySelectorAll('.card-categoria')).toHaveLength(CATEGORIAS_API.length);
      expect(tela().querySelector('[role="alert"]')).toBeNull();
    });
  });

  describe('detalhe (/categorias/:slug)', () => {
    it('busca a categoria pelo slug na API e lista as tecnologias da categoria', async () => {
      await harness.navigateByUrl('/categorias/linguagens', CategoriasComponent);
      harness.detectChanges();
      expect(tela().textContent).toContain('Carregando categoria');

      http.expectOne(urlCategoriaPorSlug('linguagens')).flush(categoriaApi('linguagens'));
      responderTecnologias();
      await atualizar();

      expect(tela().querySelector('h1')?.textContent).toContain('Linguagens');
      expect(tela().querySelector('a[href="/tecnologia/java"]')).not.toBeNull();
      expect(tela().querySelector('a[href="/tecnologia/c"]')).not.toBeNull();
      expect(tela().querySelector('a[href="/tecnologia/html"]')).toBeNull();
    });

    it('mostra o estado vazio quando a categoria não tem tecnologias', async () => {
      await harness.navigateByUrl('/categorias/ferramentas', CategoriasComponent);
      http.expectOne(urlCategoriaPorSlug('ferramentas')).flush(categoriaApi('ferramentas'));
      responderTecnologias();
      await atualizar();

      expect(tela().querySelector('h1')?.textContent).toContain('Ferramentas');
      expect(tela().textContent).toContain('Nenhuma tecnologia nesta categoria ainda');
    });

    it('informa quando a API responde 404 para o slug', async () => {
      await harness.navigateByUrl('/categorias/inexistente', CategoriasComponent);
      http.expectOne(urlCategoriaPorSlug('inexistente')).flush({ message: 'não encontrada' }, { status: 404, statusText: 'Not Found' });
      responderTecnologias();
      await atualizar();

      expect(tela().textContent).toContain('Categoria não encontrada');
      expect(tela().textContent).not.toContain('Não foi possível carregar');
    });

    it('mostra o erro de rede e permite tentar novamente', async () => {
      await harness.navigateByUrl('/categorias/web', CategoriasComponent);
      http.expectOne(urlCategoriaPorSlug('web')).error(new ProgressEvent('error'));
      responderTecnologias();
      await atualizar();

      expect(tela().querySelector('[role="alert"]')?.textContent).toContain('Não foi possível conectar ao servidor');
      (tela().querySelector('button.btn-primary-sm') as HTMLButtonElement).click();
      http.expectOne(urlCategoriaPorSlug('web')).flush(categoriaApi('web'));
      responderTecnologias();
      await atualizar();

      expect(tela().querySelector('h1')?.textContent).toContain('Web');
      expect(tela().querySelector('a[href="/tecnologia/html"]')).not.toBeNull();
    });

    it('ao trocar de categoria ignora a resposta atrasada da anterior', async () => {
      await harness.navigateByUrl('/categorias/linguagens', CategoriasComponent);
      const anterior = http.expectOne(urlCategoriaPorSlug('linguagens'));

      await harness.navigateByUrl('/categorias/web', CategoriasComponent);
      http.expectOne(urlCategoriaPorSlug('web')).flush(categoriaApi('web'));
      anterior.flush(categoriaApi('linguagens'));
      responderTecnologias();
      await atualizar();

      expect(tela().querySelector('h1')?.textContent).toContain('Web');
    });
  });
});
