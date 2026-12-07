import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_URL, AuthService } from '../../core/services/auth.service';
import {
  CATEGORIAS_API,
  URL_CATEGORIAS,
  categoriaApi,
  responderListaDeCategorias,
} from '../../core/testing/categorias-api.testing';
import { AdminComponent } from './admin.component';

describe('AdminComponent · seção Categorias', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('devresumos_token', 'token-admin');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/:secao', component: AdminComponent }]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    // O AuthService valida o token salvo assim que é criado.
    TestBed.inject(AuthService);
    harness = await RouterTestingHarness.create();
    http.expectOne(`${API_URL}/auth/me`).flush({ id: 'u1', nome: 'Admin', email: 'a@a.dev', perfil: 'admin', criadoEm: '' });
  });

  afterEach(() => http.verify());

  const tela = () => harness.routeNativeElement as HTMLElement;
  const linhas = () => Array.from(tela().querySelectorAll('.admin-table tbody tr'));
  const textoDasLinhas = () => linhas().map((linha) => linha.textContent?.replace(/\s+/g, ' ').trim() ?? '');

  async function atualizar(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  async function abrir(respostaLista: 'ok' | 'pendente' = 'ok'): Promise<void> {
    await harness.navigateByUrl('/admin/categorias', AdminComponent);
    http.expectOne({ method: 'GET', url: `${API_URL}/usuarios` }).flush([]);
    http.expectOne(`${API_URL}/tecnologias`).flush([
      {
        id: 'tec-java',
        nome: 'Java',
        slug: 'java',
        descricao: 'Tecnologia da API',
        categoriaId: 'cat-1',
        categoria: categoriaApi('linguagens'),
        popular: true,
        recente: false,
      },
    ]);
    http.expectOne(`${API_URL}/conteudos`).flush([]);
    http.expectOne(`${API_URL}/exemplos`).flush([]);
    if (respostaLista === 'ok') responderListaDeCategorias(http);
    await atualizar();
  }

  function digitar(seletor: string, valor: string): void {
    const campo = tela().querySelector(seletor) as HTMLInputElement | HTMLTextAreaElement;
    campo.value = valor;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function clicar(elemento: Element | null): void {
    (elemento as HTMLElement).click();
  }

  function botaoDaLinha(nome: string, classe: 'edit' | 'delete'): HTMLElement {
    const linha = linhas().find((item) => item.querySelector('td')?.textContent?.trim() === nome);
    return linha?.querySelector(`.btn-action.${classe}`) as HTMLElement;
  }

  async function enviarFormulario(): Promise<void> {
    tela().querySelector('.admin-modal form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await atualizar();
  }

  describe('listagem', () => {
    it('mostra "Carregando" e depois a tabela com as categorias da API', async () => {
      await abrir('pendente');
      expect(textoDasLinhas()).toEqual(['Carregando categorias...']);

      responderListaDeCategorias(http);
      await atualizar();
      expect(linhas()).toHaveLength(CATEGORIAS_API.length);
      expect(textoDasLinhas()[2]).toContain('Banco de Dados');
      expect(textoDasLinhas()[2]).toContain('banco-de-dados');
    });

    it('mostra o erro com "Tentar novamente"', async () => {
      await abrir('pendente');
      http.expectOne(URL_CATEGORIAS).flush({ message: 'Banco indisponível.' }, { status: 500, statusText: 'Erro' });
      await atualizar();

      expect(tela().querySelector('.admin-table [role="alert"]')?.textContent).toContain('Banco indisponível.');
      clicar(tela().querySelector('.admin-table [role="alert"] button'));
      responderListaDeCategorias(http);
      await atualizar();
      expect(linhas()).toHaveLength(CATEGORIAS_API.length);
    });

    it('mostra o estado vazio quando não há categorias', async () => {
      await abrir('pendente');
      responderListaDeCategorias(http, []);
      await atualizar();
      expect(textoDasLinhas()).toEqual([expect.stringContaining('Nenhuma categoria cadastrada ainda')]);
    });

    it('filtra por nome ou descrição e avisa quando nada confere', async () => {
      await abrir();
      digitar('.admin-search-input', 'banco');
      await atualizar();
      expect(linhas()).toHaveLength(1);
      expect(textoDasLinhas()[0]).toContain('Banco de Dados');

      digitar('.admin-search-input', 'zzz');
      await atualizar();
      expect(textoDasLinhas()).toEqual([expect.stringContaining('Nenhuma categoria encontrada para o filtro')]);
    });
  });

  describe('criar e editar', () => {
    it('cria uma categoria pela API, fecha o modal e mostra mensagem de sucesso', async () => {
      await abrir();
      clicar(tela().querySelector('.admin-section-header .btn-primary'));
      await atualizar();
      expect(tela().querySelector('.admin-modal')).not.toBeNull();

      digitar('#cat-nome', '  DevOps ');
      digitar('#cat-descricao', 'Infra e entrega');
      await enviarFormulario();

      const req = http.expectOne({ method: 'POST', url: URL_CATEGORIAS });
      expect(req.request.headers.get('Authorization')).toBe('Bearer token-admin');
      expect(req.request.body).toEqual({ nome: 'DevOps', descricao: 'Infra e entrega' });
      req.flush({ id: 'cat-7', nome: 'DevOps', slug: 'devops', descricao: 'Infra e entrega', ordem: 7 });
      await atualizar();

      expect(tela().querySelector('.admin-modal')).toBeNull();
      expect(tela().querySelector('.admin-toast-success')?.textContent).toContain('Categoria "DevOps" adicionada com sucesso!');
      expect(textoDasLinhas().some((linha) => linha.includes('DevOps') && linha.includes('devops'))).toBe(true);
    });

    it('não envia nome vazio nem só com espaços', async () => {
      await abrir();
      clicar(tela().querySelector('.admin-section-header .btn-primary'));
      await atualizar();

      digitar('#cat-nome', '   ');
      await enviarFormulario();

      expect(tela().querySelector('.field-error-text')?.textContent).toContain('O nome da categoria é obrigatório.');
      expect(tela().querySelector('.admin-modal')).not.toBeNull();
      http.expectNone(URL_CATEGORIAS);
    });

    it('mantém o modal aberto e mostra o erro quando o nome já existe (409)', async () => {
      await abrir();
      clicar(tela().querySelector('.admin-section-header .btn-primary'));
      await atualizar();
      digitar('#cat-nome', 'Web');
      await enviarFormulario();

      http.expectOne({ method: 'POST', url: URL_CATEGORIAS }).flush(
        { message: 'Já existe uma categoria com este nome.', campo: 'nome' },
        { status: 409, statusText: 'Conflict' },
      );
      await atualizar();

      expect(tela().querySelector('.admin-modal .form-alert-error')?.textContent).toContain('Já existe uma categoria com este nome.');
      expect(tela().querySelector('.admin-toast-success')).toBeNull();
      expect(linhas()).toHaveLength(CATEGORIAS_API.length);
    });

    it('edita uma categoria existente via PATCH', async () => {
      await abrir();
      clicar(botaoDaLinha('Web', 'edit'));
      await atualizar();
      expect((tela().querySelector('#cat-nome') as HTMLInputElement).value).toBe('Web');

      digitar('#cat-nome', 'Web Moderna');
      await enviarFormulario();

      const req = http.expectOne({ method: 'PATCH', url: `${URL_CATEGORIAS}/cat-6` });
      expect(req.request.body).toEqual({ nome: 'Web Moderna', descricao: categoriaApi('web').descricao });
      req.flush({ ...categoriaApi('web'), nome: 'Web Moderna', slug: 'web-moderna' });
      await atualizar();

      expect(tela().querySelector('.admin-toast-success')?.textContent).toContain('Categoria "Web Moderna" atualizada com sucesso!');
      expect(textoDasLinhas().some((linha) => linha.includes('web-moderna'))).toBe(true);
    });
  });

  describe('excluir', () => {
    it('pede confirmação, exclui pela API e mostra mensagem de sucesso', async () => {
      await abrir();
      clicar(botaoDaLinha('Ferramentas', 'delete'));
      await atualizar();

      const modal = tela().ownerDocument.querySelector('.modal-danger') ?? tela().querySelector('.modal-danger');
      expect(modal?.textContent).toContain('Ferramentas');
      http.expectNone({ method: 'DELETE', url: `${URL_CATEGORIAS}/cat-4` });

      clicar(modal!.querySelector('.btn-danger'));
      const req = http.expectOne({ method: 'DELETE', url: `${URL_CATEGORIAS}/cat-4` });
      expect(req.request.headers.get('Authorization')).toBe('Bearer token-admin');
      req.flush({ mensagem: 'Categoria excluída com sucesso.' });
      await atualizar();

      expect(tela().querySelector('.modal-danger')).toBeNull();
      expect(tela().querySelector('.admin-toast-success')?.textContent).toContain('"Ferramentas" foi excluído com sucesso!');
      expect(textoDasLinhas().some((linha) => linha.startsWith('Ferramentas'))).toBe(false);
    });

    it('cancelar não chama a API', async () => {
      await abrir();
      clicar(botaoDaLinha('Ferramentas', 'delete'));
      await atualizar();
      clicar(tela().querySelector('.modal-danger .btn-ghost-sm'));
      await atualizar();

      expect(tela().querySelector('.modal-danger')).toBeNull();
      expect(linhas()).toHaveLength(CATEGORIAS_API.length);
    });

    it('bloqueia a confirmação quando há tecnologias vinculadas', async () => {
      await abrir();
      clicar(botaoDaLinha('Linguagens', 'delete'));
      await atualizar();

      const confirmar = tela().querySelector('.modal-danger .btn-danger') as HTMLButtonElement;
      expect(confirmar.disabled).toBe(true);
      expect(tela().querySelector('.modal-danger')?.textContent).toContain('não pode ser excluída enquanto houver vínculos');
    });

    it('mostra a mensagem do servidor quando a API recusa a exclusão (409)', async () => {
      await abrir();
      clicar(botaoDaLinha('Frameworks', 'delete'));
      await atualizar();
      clicar(tela().querySelector('.modal-danger .btn-danger'));

      const mensagem = 'Não é possível excluir a categoria "Frameworks": ela possui 3 tecnologia(s) vinculada(s).';
      http.expectOne({ method: 'DELETE', url: `${URL_CATEGORIAS}/cat-5` }).flush({ message: mensagem }, { status: 409, statusText: 'Conflict' });
      await atualizar();

      expect(tela().querySelector('.admin-toast-error')?.textContent).toContain(mensagem);
      expect(tela().querySelector('.admin-toast-success')).toBeNull();
      expect(textoDasLinhas().some((linha) => linha.startsWith('Frameworks'))).toBe(true);
    });
  });
});
