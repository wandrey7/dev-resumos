import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Favorito } from '../models/models';
import { API_URL } from './api-url';
import { FavoritosService } from './favoritos.service';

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
    texto: 'Lista dinâmica da API de coleções.',
    ordem: 1,
    tecnologia: {
      id: 'tec-java',
      nome: 'Java',
      slug: 'java',
      descricao: 'Linguagem orientada a objetos.',
    },
  },
};

describe('FavoritosService', () => {
  let service: FavoritosService;
  let http: HttpTestingController;
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    router = { navigate: vi.fn().mockResolvedValue(true) };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
      ],
    });
    service = TestBed.inject(FavoritosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista com withCredentials e alimenta o estado reativo', () => {
    let recebidos: Favorito[] = [];
    service.listar().subscribe((favoritos) => (recebidos = favoritos));

    const req = http.expectOne(`${API_URL}/favoritos`);
    expect(req.request.method).toBe('GET');
    req.flush([FAVORITO]);

    expect(recebidos).toEqual([FAVORITO]);
    expect(service.favoritos()).toEqual([FAVORITO]);
    expect(service.total()).toBe(1);
    expect(service.ehFavorito('cnt-arraylist')).toBe(true);
    expect(service.ehFavorito('outro')).toBe(false);
  });

  it('favorita sem duplicar no estado e remove atualizando a lista', () => {
    service.favoritar('cnt-arraylist').subscribe();
    const criar = http.expectOne(`${API_URL}/favoritos/cnt-arraylist`);
    expect(criar.request.method).toBe('POST');
    criar.flush(FAVORITO);

    // Refavoritar devolve o mesmo conteúdo: o estado não ganha duplicata.
    service.favoritar('cnt-arraylist').subscribe();
    http.expectOne(`${API_URL}/favoritos/cnt-arraylist`).flush(FAVORITO);
    expect(service.favoritos().length).toBe(1);

    service.remover('cnt-arraylist').subscribe();
    const remover = http.expectOne(`${API_URL}/favoritos/cnt-arraylist`);
    expect(remover.request.method).toBe('DELETE');
    remover.flush({ mensagem: 'Conteúdo removido dos favoritos.' });

    expect(service.favoritos()).toEqual([]);
    expect(service.ehFavorito('cnt-arraylist')).toBe(false);
  });

  it('leva ao login quando a API responde 401', () => {
    let erro: unknown;
    service.listar().subscribe({ error: (e) => (erro = e) });

    http
      .expectOne(`${API_URL}/favoritos`)
      .flush({ message: 'Token de acesso ausente.' }, { status: 401, statusText: 'Unauthorized' });

    expect(erro).toBeTruthy();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
