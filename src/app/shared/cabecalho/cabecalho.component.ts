import { Component, computed, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { FavoritosService } from '../../core/services/favoritos.service';

@Component({
  selector: 'app-cabecalho',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <header class="site-header">
      <div class="header-container">
        <a routerLink="/" class="header-logo">
          <span class="logo-badge">DR</span>
          <span class="logo-text">Dev<span class="logo-highlight">Resumos</span></span>
        </a>

        <nav class="nav-links">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="nav-link">Início</a>
          <a routerLink="/categorias" routerLinkActive="active" class="nav-link">Categorias</a>
          <a routerLink="/pesquisa" routerLinkActive="active" class="nav-link">Pesquisa</a>
          <a routerLink="/favoritos" routerLinkActive="active" class="nav-link">
            Favoritos
            @if (totalFavoritos()) {
              <span class="favoritos-contador">{{ totalFavoritos() }}</span>
            }
          </a>
        </nav>

        <!-- Ações do Usuário (Desktop) -->
        <ng-container *ngIf="usuario() as u; else acoesDeslogado">
          <div class="header-actions">
            <a *ngIf="ehAdmin()" routerLink="/admin" class="nav-link admin-link">
              Admin <span class="admin-indicator"></span>
            </a>
            <div class="user-profile">
              <span class="user-avatar">{{ iniciais(u.nome) }}</span>
              <div class="user-meta">
                <span class="user-name">{{ u.nome }}</span>
                <span class="user-role">{{ ehAdmin() ? 'Administrador' : 'Usuário' }}</span>
              </div>
            </div>
            <button type="button" class="btn-logout" (click)="sair()">Sair</button>
          </div>
        </ng-container>
        <ng-template #acoesDeslogado>
          <div class="header-actions">
            <a routerLink="/login" class="btn-ghost">Entrar</a>
            <a routerLink="/cadastro" class="btn-primary-sm">Cadastrar</a>
          </div>
        </ng-template>

        <button
          #botaoMenu
          type="button"
          class="mobile-menu-btn"
          (click)="toggleMenuMobile()"
          [attr.aria-expanded]="menuMobileAberto"
          [attr.aria-label]="menuMobileAberto ? 'Fechar menu de navegação' : 'Abrir menu de navegação'"
          aria-controls="mobile-navigation"
          (keydown.escape)="fecharMenuMobile(botaoMenu)"
        >
          <svg *ngIf="!menuMobileAberto" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
          <svg *ngIf="menuMobileAberto" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <!-- Menu Mobile Dropdown -->
      <nav
        id="mobile-navigation"
        class="mobile-dropdown"
        aria-label="Navegação móvel"
        [hidden]="!menuMobileAberto"
        (keydown.escape)="fecharMenuMobile(botaoMenu)"
      >
        <a routerLink="/" (click)="fecharMenuMobile(botaoMenu)" class="mobile-link">Início</a>
        <a routerLink="/categorias" (click)="fecharMenuMobile(botaoMenu)" class="mobile-link">Categorias</a>
        <a routerLink="/pesquisa" (click)="fecharMenuMobile(botaoMenu)" class="mobile-link">Pesquisa</a>
        <a routerLink="/favoritos" (click)="fecharMenuMobile(botaoMenu)" class="mobile-link">
          Favoritos
          @if (totalFavoritos()) {
            <span class="favoritos-contador">{{ totalFavoritos() }}</span>
          }
        </a>

        <div class="mobile-auth-section">
          <ng-container *ngIf="usuario() as u; else mobileDeslogado">
            <div class="mobile-user-row">
              <span class="user-avatar">{{ iniciais(u.nome) }}</span>
              <div class="user-meta">
                <span class="user-name">{{ u.nome }}</span>
                <span class="user-role">{{ ehAdmin() ? 'Administrador' : 'Usuário' }}</span>
              </div>
            </div>
            <a *ngIf="ehAdmin()" routerLink="/admin" (click)="fecharMenuMobile(botaoMenu)" class="btn-ghost-full">Painel Admin</a>
            <button type="button" class="btn-logout-full" (click)="sair()">Sair da conta</button>
          </ng-container>
          <ng-template #mobileDeslogado>
            <a routerLink="/login" (click)="fecharMenuMobile(botaoMenu)" class="btn-ghost-full">Entrar</a>
            <a routerLink="/cadastro" (click)="fecharMenuMobile(botaoMenu)" class="btn-primary-full">Cadastrar</a>
          </ng-template>
        </div>
      </nav>
    </header>
  `,
  styles: `
    .favoritos-contador {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 1.25rem;
      height: 1.25rem;
      margin-left: 0.35rem;
      padding: 0 0.3rem;
      background: var(--accent-primary);
      color: #fff;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
      line-height: 1;
    }
  `,
})
export class CabecalhoComponent {
  private readonly auth = inject(AuthService);
  private readonly favoritosService = inject(FavoritosService);
  private readonly router = inject(Router);

  readonly usuario = this.auth.usuarioAtual;
  readonly ehAdmin = computed(() => this.usuario()?.perfil === 'admin');
  readonly totalFavoritos = this.favoritosService.total;
  menuMobileAberto = false;

  constructor() {
    // Ao entrar/sair da conta, carrega ou zera o contador de favoritos.
    effect(() => {
      if (this.usuario()) {
        this.favoritosService.carregar();
      } else {
        this.favoritosService.limpar();
      }
    });
  }

  iniciais(nome: string): string {
    return nome.trim().charAt(0).toUpperCase() || '?';
  }

  toggleMenuMobile(): void {
    this.menuMobileAberto = !this.menuMobileAberto;
  }

  fecharMenuMobile(botaoMenu?: HTMLButtonElement): void {
    this.menuMobileAberto = false;
    botaoMenu?.focus();
  }

  async sair(): Promise<void> {
    await this.auth.logout();
    this.fecharMenuMobile();
    void this.router.navigate(['/']);
  }
}
