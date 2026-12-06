import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from './auth.service';
import { CategoriasService, ErroCategoria } from './categorias.service';
import { DadosService } from './dados.service';
import {
  CATEGORIAS_API,
  URL_CATEGORIAS,
  categoriaApi,
  responderListaDeCategorias,
  urlCategoriaPorSlug,
} from '../testing/categorias-api.testing';

describe('CategoriasService', () => {
  let http: HttpTestingController;
  let service: CategoriasService;

  function criarServico(comToken = false): void {
    localStorage.clear();
    if (comToken) localStorage.setItem('devresumos_token', 'token-admin');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(CategoriasService);
    if (comToken) {
      // O AuthService valida o token salvo assim que é criado.
      http.expectOne(`${API_URL}/auth/me`).flush({ id: 'u1', nome: 'Admin', email: 'a@a.dev', perfil: 'admin', criadoEm: '' });
    }
  }

  afterEach(() => http.verify());

  it('carrega a lista da API, sem token, e espelha no DadosService', async () => {
    criarServico();
    const pendente = service.carregar();
    expect(service.carregando()).toBe(true);

    const req = http.expectOne({ method: 'GET', url: URL_CATEGORIAS });
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([...CATEGORIAS_API].reverse());
    await pendente;

    expect(service.carregando()).toBe(false);
    expect(service.carregada()).toBe(true);
    expect(service.erro()).toBeNull();
    expect(service.categorias().map((item) => item.slug)).toEqual(CATEGORIAS_API.map((item) => item.slug));
    expect(TestBed.inject(DadosService).getCategorias()).toEqual(service.categorias());
  });

  it('junta chamadas simultâneas em uma só requisição', async () => {
    criarServico();
    const a = service.carregar();
    const b = service.carregar();
    responderListaDeCategorias(http);
    await Promise.all([a, b]);
    expect(service.categorias()).toHaveLength(CATEGORIAS_API.length);
  });

  it('registra o erro de carregamento sem rejeitar e permite tentar de novo', async () => {
    criarServico();
    const falha = service.carregar();
    http.expectOne(URL_CATEGORIAS).flush({ message: 'x' }, { status: 500, statusText: 'Erro' });
    await falha;

    expect(service.erro()).toBe('x');
    expect(service.carregando()).toBe(false);
    expect(service.carregada()).toBe(false);

    const retry = service.carregar();
    responderListaDeCategorias(http);
    await retry;
    expect(service.erro()).toBeNull();
    expect(service.categorias()).toHaveLength(CATEGORIAS_API.length);
  });

  it('traduz falha de rede para uma mensagem amigável', async () => {
    criarServico();
    const falha = service.carregar();
    http.expectOne(URL_CATEGORIAS).error(new ProgressEvent('error'));
    await falha;
    expect(service.erro()).toContain('Não foi possível conectar ao servidor');
  });

  it('consulta por slug e devolve null quando a API responde 404', async () => {
    criarServico();
    const achada = service.buscarPorSlug('web');
    http.expectOne(urlCategoriaPorSlug('web')).flush(categoriaApi('web'));
    expect(await achada).toEqual(categoriaApi('web'));

    const ausente = service.buscarPorSlug('nao-existe');
    http.expectOne(urlCategoriaPorSlug('nao-existe')).flush({ message: 'não encontrada' }, { status: 404, statusText: 'Not Found' });
    expect(await ausente).toBeNull();
  });

  it('propaga outros erros da consulta por slug', async () => {
    criarServico();
    const erro = service.buscarPorSlug('web');
    http.expectOne(urlCategoriaPorSlug('web')).flush({}, { status: 500, statusText: 'Erro' });
    await expect(erro).rejects.toBeInstanceOf(ErroCategoria);
  });

  describe('com sessão de admin', () => {
    beforeEach(async () => {
      criarServico(true);
      const carga = service.carregar();
      responderListaDeCategorias(http);
      await carga;
    });

    it('cria enviando o token e inclui na lista em ordem', async () => {
      const criacao = service.criar({ nome: 'DevOps', descricao: 'Infra', ordem: 7 });
      const req = http.expectOne({ method: 'POST', url: URL_CATEGORIAS });
      expect(req.request.headers.get('Authorization')).toBe('Bearer token-admin');
      expect(req.request.body).toEqual({ nome: 'DevOps', descricao: 'Infra', ordem: 7 });
      req.flush({ id: 'cat-7', nome: 'DevOps', slug: 'devops', descricao: 'Infra', ordem: 7 });

      expect((await criacao).slug).toBe('devops');
      expect(service.categorias().at(-1)?.nome).toBe('DevOps');
      expect(TestBed.inject(DadosService).getCategoriaBySlug('devops')).toBeDefined();
    });

    it('expõe o campo e a mensagem do 409 de nome duplicado', async () => {
      const criacao = service.criar({ nome: 'Web' });
      http.expectOne({ method: 'POST', url: URL_CATEGORIAS }).flush(
        { message: 'Já existe uma categoria com este nome.', campo: 'nome' },
        { status: 409, statusText: 'Conflict' },
      );
      let erro: unknown;
      try {
        await criacao;
      } catch (e) {
        erro = e;
      }
      expect(erro).toBeInstanceOf(ErroCategoria);
      expect(erro).toMatchObject({
        message: 'Já existe uma categoria com este nome.',
        status: 409,
        campo: 'nome',
      });
      expect(service.categorias()).toHaveLength(CATEGORIAS_API.length);
    });

    it('atualiza por PATCH, troca na lista e renomeia nas tecnologias vinculadas', async () => {
      const dados = TestBed.inject(DadosService);
      const atualizacao = service.atualizar('cat-6', { nome: 'Web Moderna' });
      const req = http.expectOne({ method: 'PATCH', url: `${URL_CATEGORIAS}/cat-6` });
      expect(req.request.headers.get('Authorization')).toBe('Bearer token-admin');
      req.flush({ ...categoriaApi('web'), nome: 'Web Moderna', slug: 'web-moderna' });
      await atualizacao;

      expect(service.categorias().find((item) => item.id === 'cat-6')?.slug).toBe('web-moderna');
      expect(dados.getTecnologiaBySlug('html')?.categoriaNome).toBe('Web');
    });

    it('exclui por DELETE e remove da lista', async () => {
      const exclusao = service.excluir('cat-4');
      const req = http.expectOne({ method: 'DELETE', url: `${URL_CATEGORIAS}/cat-4` });
      expect(req.request.headers.get('Authorization')).toBe('Bearer token-admin');
      req.flush({ mensagem: 'Categoria excluída com sucesso.' });
      await exclusao;
      expect(service.categorias().some((item) => item.id === 'cat-4')).toBe(false);
    });

    it('mantém a categoria e mostra a mensagem do servidor quando há tecnologias vinculadas', async () => {
      const mensagem = 'Não é possível excluir a categoria "Linguagens": ela possui 2 tecnologia(s) vinculada(s).';
      const exclusao = service.excluir('cat-1');
      http.expectOne({ method: 'DELETE', url: `${URL_CATEGORIAS}/cat-1` }).flush({ message: mensagem }, { status: 409, statusText: 'Conflict' });

      await expect(exclusao).rejects.toThrow(mensagem);
      expect(service.categorias().some((item) => item.id === 'cat-1')).toBe(true);
    });

    it.each([
      [401, 'Sua sessão expirou'],
      [403, 'Você não tem permissão'],
      [404, 'A categoria selecionada não foi encontrada.'],
    ])('traduz o status %i', async (status, trecho) => {
      const exclusao = service.excluir('cat-2');
      http.expectOne(`${URL_CATEGORIAS}/cat-2`).flush(
        { message: 'A categoria selecionada não foi encontrada.' },
        { status, statusText: 'Erro' },
      );
      await expect(exclusao).rejects.toThrow(trecho);
    });
  });
});
