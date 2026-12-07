import { HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi, type Mock } from 'vitest';
import { AdminComponent } from './admin.component';
import { Usuario } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { CategoriasService } from '../../core/services/categorias.service';
import { ConteudosService } from '../../core/services/conteudos.service';
import { DadosService } from '../../core/services/dados.service';
import { ExemplosService } from '../../core/services/exemplos.service';
import { TecnologiasService } from '../../core/services/tecnologias.service';

const usuario: Usuario = {
  id: 'usr-1',
  nome: 'Ana Souza',
  email: 'ana@exemplo.com',
  perfil: 'usuario',
  criadoEm: '2026-01-01T00:00:00.000Z',
};

describe('AdminComponent content and example API integration', () => {
  let harness: RouterTestingHarness;
  let conteudosService: {
    listar: Mock;
    criar: Mock;
    atualizar: Mock;
    excluir: Mock;
  };
  let exemplosService: {
    listar: Mock;
    criar: Mock;
    atualizar: Mock;
    excluir: Mock;
  };
  let tecnologiasService: {
    listar: Mock;
    criar: Mock;
    atualizar: Mock;
    excluir: Mock;
  };
  const headers = new HttpHeaders({ Authorization: 'Bearer admin-token' });
  const tecnologia = {
    id: 'api-technology-id',
    nome: 'PostgreSQL Tech',
    slug: 'postgresql-tech',
    descricao: 'Tecnologia da API',
    categoriaId: 'api-category-id',
    popular: false,
    recente: false,
  };
  const categoria = {
    id: 'api-category-id',
    nome: 'Categoria da API',
    slug: 'categoria-da-api',
    descricao: 'Categoria carregada do servidor.',
  };
  const conteudo = {
    id: 'api-content-id',
    tecnologiaId: tecnologia.id,
    titulo: 'Conteúdo da API',
    slug: 'conteudo-da-api',
    texto: 'Texto vindo da API.',
    ordem: 0,
  };
  const exemplo = {
    id: 'api-example-id',
    conteudoId: conteudo.id,
    titulo: 'Exemplo da API',
    linguagem: 'typescript',
    codigo: 'const answer = 42;',
    explicacao: null,
    ordem: 0,
  };

  beforeEach(async () => {
    tecnologiasService = {
      listar: vi.fn().mockReturnValue(of([tecnologia])),
      criar: vi.fn().mockReturnValue(of(tecnologia)),
      atualizar: vi.fn().mockReturnValue(of(tecnologia)),
      excluir: vi.fn().mockReturnValue(of({ mensagem: 'ok' })),
    };
    conteudosService = {
      listar: vi.fn().mockReturnValue(of([conteudo])),
      criar: vi.fn().mockReturnValue(of(conteudo)),
      atualizar: vi.fn().mockReturnValue(of(conteudo)),
      excluir: vi.fn().mockReturnValue(of({ mensagem: 'ok' })),
    };
    exemplosService = {
      listar: vi.fn().mockReturnValue(of([exemplo])),
      criar: vi.fn().mockReturnValue(of(exemplo)),
      atualizar: vi.fn().mockReturnValue(of(exemplo)),
      excluir: vi.fn().mockReturnValue(of({ mensagem: 'ok' })),
    };
    TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [
        provideRouter([{ path: 'admin/:secao', component: AdminComponent }]),
        {
          provide: AuthService,
          useValue: {
            usuarioAtual: signal({
              id: 'admin-id',
              nome: 'Admin',
              email: 'admin@example.test',
              perfil: 'admin',
              criadoEm: '2026-01-01',
            }),
            cabecalhosAutenticacao: headers,
            ehAdmin: true,
            getUsuarios: vi.fn().mockResolvedValue([]),
            logout: vi.fn().mockResolvedValue(undefined),
          },
        },
        { provide: TecnologiasService, useValue: tecnologiasService },
        {
          provide: CategoriasService,
          useValue: {
            carregar: vi.fn().mockImplementation(async () => {
              TestBed.inject(DadosService).sincronizarCategorias([categoria]);
            }),
            categorias: signal([categoria]),
            erro: signal(null),
          },
        },
        { provide: ConteudosService, useValue: conteudosService },
        { provide: ExemplosService, useValue: exemplosService },
        DadosService,
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('loads content, examples, and selector data from API services, not local records', async () => {
    await harness.navigateByUrl('/admin/conteudos', AdminComponent);
    await harness.fixture.whenStable();
    harness.detectChanges();

    const component = harness.routeDebugElement!.componentInstance as AdminComponent;
    expect(component.conteudos).toEqual([conteudo]);
    expect(component.exemplos).toEqual([exemplo]);
    expect(component.tecnologias).toEqual([tecnologia]);
    expect(component.categoriasTecnologia).toEqual([categoria]);
    expect(component.conteudos[0].id).toBe('api-content-id');
    expect(component.tecnologias[0].id).toBe('api-technology-id');
    expect(
      TestBed.inject(DadosService)
        .getConteudos()
        .some((item) => item.id === conteudo.id),
    ).toBe(false);
    expect(conteudosService.listar).toHaveBeenCalled();
    expect(exemplosService.listar).toHaveBeenCalled();

    component.secaoAtiva = 'tecnologias';
    component.abrirModalCriacao();
    expect(component.formTecnologia.get('categoriaId')?.value).toBe(categoria.id);
  });

  it('creates content with the API technology ID and only reports success after confirmation', async () => {
    await harness.navigateByUrl('/admin/conteudos', AdminComponent);
    await harness.fixture.whenStable();
    const component = harness.routeDebugElement!.componentInstance as AdminComponent;
    component.secaoAtiva = 'conteudos';
    component.abrirModalCriacao();
    expect(component.formConteudo.get('tecnologiaId')?.value).toBe('api-technology-id');
    component.formConteudo.setValue({
      titulo: ' Novo conteúdo ',
      tecnologiaId: tecnologia.id,
      texto: ' Texto explicativo ',
      ordem: 0,
    });

    const operation = component.salvarConteudo();
    expect(component.mensagemSucesso).toBe('');
    await operation;

    expect(conteudosService.criar).toHaveBeenCalledWith(
      {
        titulo: 'Novo conteúdo',
        tecnologiaId: 'api-technology-id',
        texto: 'Texto explicativo',
        ordem: 0,
      },
      headers,
    );
    expect(conteudosService.listar).toHaveBeenCalledTimes(2);
    expect(component.mensagemSucesso).toContain('adicionado com sucesso');
  });

  it('creates a technology using the category ID loaded from the API selector', async () => {
    await harness.navigateByUrl('/admin/tecnologias', AdminComponent);
    await harness.fixture.whenStable();
    const component = harness.routeDebugElement!.componentInstance as AdminComponent;
    component.secaoAtiva = 'tecnologias';
    component.abrirModalCriacao();
    component.formTecnologia.setValue({
      nome: ' Nova Tecnologia ',
      categoriaId: categoria.id,
      descricao: ' Descrição da API ',
      resumo: '',
      versao: '',
      icone: '',
      popular: true,
      recente: false,
    });

    await component.salvarTecnologia();

    expect(tecnologiasService.criar).toHaveBeenCalledWith(
      {
        nome: 'Nova Tecnologia',
        categoriaId: categoria.id,
        descricao: 'Descrição da API',
        resumo: '',
        versao: '',
        icone: '',
        popular: true,
        recente: false,
      },
      headers,
    );
    expect(component.mensagemSucesso).toContain('adicionada com sucesso');
  });

  it('creates an example with the API content ID and reports API failures as errors', async () => {
    await harness.navigateByUrl('/admin/exemplos', AdminComponent);
    await harness.fixture.whenStable();
    const component = harness.routeDebugElement!.componentInstance as AdminComponent;
    component.secaoAtiva = 'exemplos';
    component.abrirModalCriacao();
    expect(component.formExemplo.get('conteudoId')?.value).toBe('api-content-id');
    component.formExemplo.setValue({
      titulo: 'Novo exemplo',
      conteudoId: 'api-content-id',
      linguagem: 'typescript',
      codigo: 'const x = 1;',
      explicacao: '',
      ordem: 0,
    });
    exemplosService.criar.mockReturnValueOnce(throwError(() => new Error('API recusou o exemplo')));

    await component.salvarExemplo();

    expect(exemplosService.criar).toHaveBeenCalledWith(
      {
        titulo: 'Novo exemplo',
        conteudoId: 'api-content-id',
        linguagem: 'typescript',
        codigo: 'const x = 1;',
        explicacao: undefined,
        ordem: 0,
      },
      headers,
    );
    expect(component.mensagemSucesso).toBe('');
    expect(component.mensagemErro).toContain('API recusou o exemplo');
  });

  it('updates both resource types using their real IDs and refreshes the API lists', async () => {
    await harness.navigateByUrl('/admin/conteudos', AdminComponent);
    await harness.fixture.whenStable();
    const component = harness.routeDebugElement!.componentInstance as AdminComponent;

    component.abrirModalEdicaoConteudo(conteudo);
    component.formConteudo.patchValue({ titulo: 'Conteúdo alterado' });
    await component.salvarConteudo();
    expect(conteudosService.atualizar).toHaveBeenCalledWith(
      conteudo.id,
      expect.objectContaining({ titulo: 'Conteúdo alterado' }),
      headers,
    );

    component.abrirModalEdicaoExemplo(exemplo);
    component.formExemplo.patchValue({ ordem: 3 });
    await component.salvarExemplo();
    expect(exemplosService.atualizar).toHaveBeenCalledWith(
      exemplo.id,
      expect.objectContaining({ ordem: 3 }),
      headers,
    );
    expect(component.mensagemSucesso).toContain('atualizado com sucesso');
  });

  it('waits for API deletion and refreshes both cascade-affected lists', async () => {
    await harness.navigateByUrl('/admin/conteudos', AdminComponent);
    await harness.fixture.whenStable();
    const component = harness.routeDebugElement!.componentInstance as AdminComponent;
    component.confirmarExclusao('conteudo', conteudo.id, conteudo.titulo);

    await component.executarExclusao();

    expect(conteudosService.excluir).toHaveBeenCalledWith(conteudo.id, headers);
    expect(conteudosService.listar).toHaveBeenCalledTimes(2);
    expect(exemplosService.listar).toHaveBeenCalledTimes(2);
    expect(component.mensagemSucesso).toContain('excluído com sucesso');
  });
});

describe('AdminComponent (acessibilidade e respostas assíncronas)', () => {
  function criarPainel(getUsuarios: () => Promise<Usuario[]>) {
    TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ secao: 'usuarios' })) },
        },
        {
          provide: AuthService,
          useValue: { usuarioAtual: signal(null), getUsuarios },
        },
        {
          provide: DadosService,
          useValue: {
            tecnologias$: of([]),
            categorias$: of([]),
            conteudos$: of([]),
            exemplos$: of([]),
            sincronizarCategorias: () => undefined,
            tecnologiaPertenceACategoria: () => false,
          },
        },
        {
          provide: TecnologiasService,
          useValue: {
            listar: () => of([]),
            criar: vi.fn(),
            atualizar: vi.fn(),
            excluir: vi.fn(),
          },
        },
        {
          provide: CategoriasService,
          useValue: {
            carregar: () => Promise.resolve(),
            categorias: signal([]),
            erro: signal(null),
          },
        },
        {
          provide: ConteudosService,
          useValue: {
            listar: () => of([]),
            criar: vi.fn(),
            atualizar: vi.fn(),
            excluir: vi.fn(),
          },
        },
        {
          provide: ExemplosService,
          useValue: {
            listar: () => of([]),
            criar: vi.fn(),
            atualizar: vi.fn(),
            excluir: vi.fn(),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('atualiza a tabela após a resposta assíncrona sem interação', async () => {
    let resolver!: (usuarios: Usuario[]) => void;
    const fixture = criarPainel(
      () =>
        new Promise((resolve) => {
          resolver = resolve;
        }),
    );
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(fixture.nativeElement.textContent).toContain('Nenhum usuário encontrado');
    resolver([usuario]);
    await Promise.resolve();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain(usuario.email);
    expect(fixture.nativeElement.textContent).toContain('Total: 1 registros');
  });

  it('exibe o erro de carregamento sem exigir interação', async () => {
    let rejeitar!: (error: Error) => void;
    const fixture = criarPainel(
      () =>
        new Promise((_, reject) => {
          rejeitar = reject;
        }),
    );
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 50));

    rejeitar(new Error('Não foi possível carregar os usuários.'));
    await Promise.resolve();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível carregar os usuários.',
    );
  });
});
