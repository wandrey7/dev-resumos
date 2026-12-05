import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { DadosService } from '../../core/services/dados.service';
import { Usuario } from '../../core/models/models';
import { AdminComponent } from './admin.component';

const usuario: Usuario = {
  id: 'usr-1',
  nome: 'Ana Souza',
  email: 'ana@exemplo.com',
  perfil: 'usuario',
  criadoEm: '2026-01-01T00:00:00.000Z',
};

describe('AdminComponent', () => {
  function criarPainel(getUsuarios: () => Promise<Usuario[]>) {
    TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ secao: 'usuarios' })) } },
        { provide: AuthService, useValue: { usuarioAtual: signal(null), getUsuarios } },
        { provide: DadosService, useValue: {
          tecnologias$: of([]), categorias$: of([]), conteudos$: of([]), exemplos$: of([]),
        } },
      ],
    });
    const fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('atualiza a tabela após a resposta assíncrona sem interação', async () => {
    let resolver!: (usuarios: Usuario[]) => void;
    const fixture = criarPainel(() => new Promise(resolve => { resolver = resolve; }));
    await fixture.whenStable();
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(fixture.nativeElement.textContent).toContain('Nenhum usuário encontrado');
    resolver([usuario]);
    await Promise.resolve();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain(usuario.email);
    expect(fixture.nativeElement.textContent).toContain('Total: 1 registros');
  });

  it('exibe o erro de carregamento sem exigir interação', async () => {
    let rejeitar!: (error: Error) => void;
    const fixture = criarPainel(() => new Promise((_, reject) => { rejeitar = reject; }));
    await fixture.whenStable();
    await new Promise(resolve => setTimeout(resolve, 50));

    rejeitar(new Error('Não foi possível carregar os usuários.'));
    await Promise.resolve();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Não foi possível carregar os usuários.');
  });
});
