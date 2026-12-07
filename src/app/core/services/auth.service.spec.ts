import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, API_URL } from './auth.service';
import { credenciaisInterceptor } from '../interceptors/credenciais.interceptor';
import { Usuario } from '../models/models';

const USUARIO: Usuario = {
  id: 'usr-1',
  nome: 'Ana Souza',
  email: 'ana@exemplo.com',
  perfil: 'usuario',
  criadoEm: '2026-01-01T00:00:00.000Z',
};

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  function configurar(): void {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([credenciaisInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  }

  beforeEach(() => {
    localStorage.clear();
    configurar();
  });

  afterEach(() => http.verify());

  it('login guarda o perfil e a sessão fica no cookie, não no localStorage', async () => {
    const resultado = auth.login('ana@exemplo.com', 'senha123');

    const req = http.expectOne(`${API_URL}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    req.flush({ access_token: 'token-jwt', usuario: USUARIO });

    expect(await resultado).toEqual({ ok: true });
    expect(localStorage.getItem('devresumos_token')).toBeNull();
    expect(localStorage.getItem('devresumos_sessao')).toBe('1');
    expect(auth.usuarioAtual()).toEqual(USUARIO);
    expect(auth.ehAdmin).toBe(false);
  });

  it('login inválido retorna mensagem genérica para credenciais incorretas', async () => {
    const resultado = auth.login('ana@exemplo.com', 'errada');

    http
      .expectOne(`${API_URL}/auth/login`)
      .flush({ message: 'E-mail ou senha inválidos' }, { status: 401, statusText: 'Unauthorized' });

    expect(await resultado).toEqual({ ok: false, erro: 'E-mail ou senha inválidos.' });
    expect(auth.usuarioAtual()).toBeNull();
    expect(localStorage.getItem('devresumos_sessao')).toBeNull();
  });

  it('login informa quando a API está indisponível', async () => {
    const resultado = auth.login('ana@exemplo.com', 'senha123');
    http.expectOne(`${API_URL}/auth/login`).error(new ProgressEvent('error'));

    expect(await resultado).toEqual({
      ok: false,
      erro: 'Serviço temporariamente indisponível. Tente novamente em instantes.',
    });
  });

  it('cadastro retorna ok no sucesso e campo no e-mail duplicado', async () => {
    const sucesso = auth.cadastrar('Ana Souza', 'ana@exemplo.com', 'senha1234');
    http.expectOne(`${API_URL}/auth/cadastro`).flush(USUARIO);
    expect(await sucesso).toEqual({ ok: true });

    const duplicado = auth.cadastrar('Ana', 'ana@exemplo.com', 'senha1234');
    http
      .expectOne(`${API_URL}/auth/cadastro`)
      .flush(
        { message: 'Este e-mail já está cadastrado.', campo: 'email' },
        { status: 409, statusText: 'Conflict' },
      );
    expect(await duplicado).toEqual({
      ok: false,
      erro: 'Este e-mail já está cadastrado.',
      campo: 'email',
    });
  });

  function recriarComSessao(): void {
    TestBed.resetTestingModule();
    localStorage.setItem('devresumos_sessao', '1');
    configurar();
  }

  it('logout encerra a sessão local mesmo se a API falhar', async () => {
    recriarComSessao();
    const perfil = http.expectOne(`${API_URL}/auth/me`);
    expect(perfil.request.withCredentials).toBe(true);
    perfil.flush(USUARIO);
    await auth.pronto;

    const saida = auth.logout();
    http.expectOne(`${API_URL}/auth/logout`).flush({}, { status: 401, statusText: 'Unauthorized' });
    await saida;

    expect(auth.usuarioAtual()).toBeNull();
    expect(localStorage.getItem('devresumos_sessao')).toBeNull();
  });

  it('lista usuários usando o cookie de sessão, sem token no cabeçalho', async () => {
    recriarComSessao();
    http.expectOne(`${API_URL}/auth/me`).flush(USUARIO);
    await auth.pronto;

    const lista = auth.getUsuarios();
    const req = http.expectOne(`${API_URL}/usuarios`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.withCredentials).toBe(true);
    req.flush([USUARIO]);

    expect(await lista).toEqual([USUARIO]);
  });

  it('apaga o token antigo que ficou no localStorage de versões anteriores', () => {
    TestBed.resetTestingModule();
    localStorage.setItem('devresumos_token', 'token-antigo-exposto');
    configurar();

    expect(localStorage.getItem('devresumos_token')).toBeNull();
    // sem marcador de sessão, nada é consultado no servidor
  });
});
