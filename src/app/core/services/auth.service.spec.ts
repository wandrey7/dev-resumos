import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, API_URL } from './auth.service';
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

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('login guarda o token e o perfil devolvido pela API', async () => {
    const resultado = auth.login('ana@exemplo.com', 'senha123');

    const req = http.expectOne(`${API_URL}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({ access_token: 'token-jwt', usuario: USUARIO });

    expect(await resultado).toEqual({ ok: true });
    expect(localStorage.getItem('devresumos_token')).toBe('token-jwt');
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
    expect(localStorage.getItem('devresumos_token')).toBeNull();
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

  function recriarComToken(): void {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  }

  it('logout encerra a sessão local mesmo se a API falhar', async () => {
    localStorage.setItem('devresumos_token', 'token-jwt');
    recriarComToken();
    http.expectOne(`${API_URL}/auth/me`).flush(USUARIO);
    await auth.pronto;

    const saida = auth.logout();
    http.expectOne(`${API_URL}/auth/logout`).flush({}, { status: 401, statusText: 'Unauthorized' });
    await saida;

    expect(auth.usuarioAtual()).toBeNull();
    expect(localStorage.getItem('devresumos_token')).toBeNull();
  });

  it('lista usuários com o token no cabeçalho', async () => {
    localStorage.setItem('devresumos_token', 'token-jwt');
    recriarComToken();
    http.expectOne(`${API_URL}/auth/me`).flush(USUARIO);
    await auth.pronto;

    const lista = auth.getUsuarios();
    const req = http.expectOne(`${API_URL}/usuarios`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-jwt');
    req.flush([USUARIO]);

    expect(await lista).toEqual([USUARIO]);
  });
});
