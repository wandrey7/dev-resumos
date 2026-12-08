import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Favorito } from '../../core/models/models';
import { API_URL } from '../../core/services/api-url';
import { FavoritosComponent } from './favoritos.component';

const FAVORITO: Favorito = {
  id: 'fav-1',
  usuarioId: 'usr-1',
  conteudoId: 'cnt-arraylist',
  criadoEm: '2026-01-01T00:00:00.000Z',
  conteudo: {
    id: 'cnt-arraylist',
    tecnologiaId: 'tec-java',
    titulo: 'ArrayList',
    slug: 'arraylist',
    texto: 'Lista dinâmica da API de coleções, com métodos para adicionar e remover elementos.',
    ordem: 1,
    tecnologia: {
      id: 'tec-java',
      nome: 'Java',
      slug: 'java',
      descricao: 'Linguagem orientada a objetos.',
    },
  },
};

describe('FavoritosComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'favoritos', component: FavoritosComponent }]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  const tela = () => harness.routeNativeElement as HTMLElement;

  it('lista os favoritos com tecnologia, título, trecho e link para o conteúdo', async () => {
    await harness.navigateByUrl('/favoritos', FavoritosComponent);
    http.expectOne(`${API_URL}/favoritos`).flush([FAVORITO]);
    harness.detectChanges();

    expect(tela().textContent).toContain('Java');
    expect(tela().textContent).toContain('ArrayList');
    expect(tela().textContent).toContain('Lista dinâmica da API de coleções');
    expect(tela().textContent).toContain('1 conteúdo salvo');

    const link = tela().querySelector('.favorito-titulo a');
    expect(link?.getAttribute('href')).toBe('/tecnologia/java#arraylist');
    expect(tela().querySelector('.btn-remover-favorito')?.textContent).toContain(
      'Remover dos favoritos',
    );
  });

  it('remove um favorito e atualiza a lista', async () => {
    await harness.navigateByUrl('/favoritos', FavoritosComponent);
    http.expectOne(`${API_URL}/favoritos`).flush([FAVORITO]);
    harness.detectChanges();

    (tela().querySelector('.btn-remover-favorito') as HTMLButtonElement).click();
    const req = http.expectOne(`${API_URL}/favoritos/cnt-arraylist`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ mensagem: 'Conteúdo removido dos favoritos.' });
    harness.detectChanges();

    expect(tela().textContent).toContain('Você ainda não tem favoritos');
    expect(tela().querySelector('.favorito-card')).toBeNull();
  });

  it('mostra estado vazio explicativo quando não há favoritos', async () => {
    await harness.navigateByUrl('/favoritos', FavoritosComponent);
    http.expectOne(`${API_URL}/favoritos`).flush([]);
    harness.detectChanges();

    expect(tela().textContent).toContain('Você ainda não tem favoritos');
    expect(tela().querySelector('a[href="/categorias"]')).not.toBeNull();
  });

  it('mostra erro com opção de tentar novamente', async () => {
    await harness.navigateByUrl('/favoritos', FavoritosComponent);
    http
      .expectOne(`${API_URL}/favoritos`)
      .flush({}, { status: 503, statusText: 'Service Unavailable' });
    harness.detectChanges();

    expect(tela().textContent).toContain('Não foi possível carregar seus favoritos');

    (tela().querySelector('.btn-primary-sm') as HTMLButtonElement).click();
    http.expectOne(`${API_URL}/favoritos`).flush([FAVORITO]);
    harness.detectChanges();

    expect(tela().textContent).toContain('ArrayList');
  });
});
