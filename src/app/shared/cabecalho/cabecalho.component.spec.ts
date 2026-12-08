import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { FavoritosService } from '../../core/services/favoritos.service';
import { CabecalhoComponent } from './cabecalho.component';

describe('CabecalhoComponent', () => {
  it('expõe o estado do menu e o fecha com Escape devolvendo o foco ao botão', async () => {
    TestBed.configureTestingModule({
      imports: [CabecalhoComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { usuarioAtual: signal(null), logout: async () => undefined },
        },
        {
          provide: FavoritosService,
          useValue: { total: signal(0), carregar: () => undefined, limpar: () => undefined },
        },
      ],
    });

    const fixture = TestBed.createComponent(CabecalhoComponent);
    fixture.detectChanges();

    const botao = fixture.nativeElement.querySelector('.mobile-menu-btn') as HTMLButtonElement;
    const menu = fixture.nativeElement.querySelector('#mobile-navigation') as HTMLElement;

    expect(botao.getAttribute('aria-expanded')).toBe('false');
    expect(menu.hidden).toBe(true);

    botao.click();
    fixture.detectChanges();
    expect(botao.getAttribute('aria-expanded')).toBe('true');
    expect(botao.getAttribute('aria-label')).toBe('Fechar menu de navegação');
    expect(menu.hidden).toBe(false);

    menu.querySelector('a')?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    fixture.detectChanges();

    expect(menu.hidden).toBe(true);
    expect(document.activeElement).toBe(botao);

    fixture.destroy();
  });
});
