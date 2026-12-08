import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavoritosService } from '../../core/services/favoritos.service';

type EstadoPagina = 'carregando' | 'pronto' | 'erro';

const LIMITE_TRECHO = 180;

@Component({
  selector: 'app-favoritos',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-container">
      <header class="favoritos-header">
        <h1 class="page-title">Meus favoritos</h1>
        <p class="favoritos-subtitulo">
          {{ total() }} {{ total() === 1 ? 'conteúdo salvo' : 'conteúdos salvos' }}
        </p>
      </header>

      @switch (estado()) {
        @case ('carregando') {
          <div class="empty-state-box" role="status" aria-live="polite">
            <p class="empty-text">Carregando favoritos...</p>
          </div>
        }
        @case ('erro') {
          <div class="empty-state-box" role="alert">
            <h2 class="empty-title">Não foi possível carregar seus favoritos</h2>
            <p class="empty-text">Verifique sua conexão e tente novamente.</p>
            <button type="button" class="btn-primary-sm" (click)="carregar()">
              Tentar novamente
            </button>
          </div>
        }
        @default {
          @if (favoritos().length === 0) {
            <div class="empty-state-box">
              <h2 class="empty-title">Você ainda não tem favoritos</h2>
              <p class="empty-text">
                Clique na estrela de um conteúdo na tela de tecnologia ou nos
                resultados da pesquisa para guardá-lo aqui.
              </p>
              <a routerLink="/categorias" class="btn-primary-sm">Explorar categorias</a>
            </div>
          } @else {
            <ul class="favoritos-lista">
              @for (favorito of favoritos(); track favorito.id) {
                <li class="favorito-card">
                  <div class="favorito-meta">
                    <a
                      class="favorito-tecnologia"
                      [routerLink]="['/tecnologia', favorito.conteudo.tecnologia.slug]"
                    >
                      {{ favorito.conteudo.tecnologia.nome }}
                    </a>
                  </div>
                  <h2 class="favorito-titulo">
                    <a
                      [routerLink]="['/tecnologia', favorito.conteudo.tecnologia.slug]"
                      [fragment]="favorito.conteudo.slug"
                    >
                      {{ favorito.conteudo.titulo }}
                    </a>
                  </h2>
                  <p class="favorito-trecho">{{ trecho(favorito.conteudo.texto) }}</p>
                  <button
                    type="button"
                    class="btn-remover-favorito"
                    [disabled]="removendo() === favorito.conteudoId"
                    (click)="remover(favorito.conteudoId)"
                  >
                    {{ removendo() === favorito.conteudoId ? 'Removendo...' : 'Remover dos favoritos' }}
                  </button>
                </li>
              }
            </ul>
          }
        }
      }
    </div>
  `,
  styles: `
    .page-container {
      max-width: var(--max-width);
      margin: 0 auto;
      padding: 1.5rem;
    }

    .favoritos-header {
      margin: 1.5rem 0 0.5rem;
    }

    .favoritos-subtitulo {
      color: var(--text-secondary);
    }

    .favoritos-lista {
      display: grid;
      gap: 1rem;
      margin: 1.5rem 0;
      padding: 0;
      list-style: none;
    }

    .favorito-card {
      padding: 1.25rem 1.5rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
    }

    .favorito-tecnologia {
      color: var(--accent-primary);
      font-size: 0.85rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .favorito-titulo {
      margin: 0.35rem 0 0.5rem;
      font-size: 1.15rem;
    }

    .favorito-titulo a {
      color: var(--text-primary);
    }

    .favorito-titulo a:hover {
      color: var(--accent-hover);
    }

    .favorito-trecho {
      color: var(--text-secondary);
    }

    .btn-remover-favorito {
      margin-top: 0.75rem;
      padding: 0.45rem 0.9rem;
      background: transparent;
      color: var(--danger, #e5484d);
      border: 1px solid currentColor;
      border-radius: var(--radius-sm);
      font: inherit;
      cursor: pointer;
    }

    .btn-remover-favorito:disabled {
      opacity: 0.6;
      cursor: progress;
    }

    .btn-remover-favorito:hover:not(:disabled) {
      background: var(--bg-hover, rgba(229, 72, 77, 0.1));
    }

    @media (max-width: 600px) {
      .favorito-card {
        padding: 1rem;
      }
    }
  `,
})
export class FavoritosComponent {
  private readonly favoritosService = inject(FavoritosService);

  protected readonly favoritos = this.favoritosService.favoritos;
  protected readonly total = this.favoritosService.total;
  protected readonly estado = signal<EstadoPagina>('carregando');
  protected readonly removendo = signal<string | null>(null);

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.estado.set('carregando');
    this.favoritosService.listar().subscribe({
      next: () => this.estado.set('pronto'),
      error: () => this.estado.set('erro'),
    });
  }

  protected remover(conteudoId: string): void {
    this.removendo.set(conteudoId);
    this.favoritosService.remover(conteudoId).subscribe({
      next: () => this.removendo.set(null),
      error: () => this.removendo.set(null),
    });
  }

  protected trecho(texto: string): string {
    return texto.length > LIMITE_TRECHO
      ? `${texto.slice(0, LIMITE_TRECHO).trimEnd()}…`
      : texto;
  }
}
