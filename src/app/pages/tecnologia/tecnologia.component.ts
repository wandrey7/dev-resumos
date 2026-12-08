import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { TecnologiaDetalhada } from '../../core/models/models';
import { FavoritosService } from '../../core/services/favoritos.service';
import { TecnologiasService } from '../../core/services/tecnologias.service';

type EstadoTecnologia =
  | { tipo: 'carregando' }
  | { tipo: 'carregado'; tecnologia: TecnologiaDetalhada }
  | { tipo: 'nao-encontrada' }
  | { tipo: 'erro' };

const ESTADO_CARREGANDO: EstadoTecnologia = { tipo: 'carregando' };

@Component({
  selector: 'app-tecnologia',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-container">
      @if (tecnologia(); as tecnologia) {
        <div class="page-header-nav">
          <a routerLink="/categorias" class="back-link">Todas as categorias</a>
        </div>

        <header class="category-hero-card">
          <div class="category-meta-badge">{{ tecnologia.categoria.nome }}</div>
          <h1 class="page-title">{{ tecnologia.nome }}</h1>
          @if (tecnologia.versao) {
            <p class="page-version">Versão: {{ tecnologia.versao }}</p>
          }
          @if (tecnologia.resumo) {
            <p class="page-summary">{{ tecnologia.resumo }}</p>
          }
          <p class="page-desc">{{ tecnologia.descricao }}</p>
        </header>

        @if (tecnologia.conteudos.length) {
          <div class="content-layout">
            <nav class="content-menu" aria-label="Conteúdos da tecnologia">
              <h2>Conteúdos</h2>
              <ul>
                @for (conteudo of tecnologia.conteudos; track conteudo.id) {
                  <li>
                    <a [href]="'#' + conteudo.slug">{{ conteudo.titulo }}</a>
                  </li>
                }
              </ul>
            </nav>

            <section class="section-container" aria-labelledby="content-title">
              <h2 id="content-title" class="section-title">Resumos e sintaxes</h2>
              @for (conteudo of tecnologia.conteudos; track conteudo.id) {
                <article class="assunto" [id]="conteudo.slug">
                  <div class="assunto-topo">
                    <h3>{{ conteudo.titulo }}</h3>
                    <button
                      type="button"
                      class="btn-favorito"
                      [class.ativo]="ehFavorito(conteudo.id)"
                      [attr.aria-pressed]="ehFavorito(conteudo.id)"
                      [attr.aria-label]="
                        ehFavorito(conteudo.id)
                          ? 'Remover dos favoritos: ' + conteudo.titulo
                          : 'Favoritar: ' + conteudo.titulo
                      "
                      (click)="alternarFavorito(conteudo.id)"
                    >
                      <span aria-hidden="true">{{ ehFavorito(conteudo.id) ? '★' : '☆' }}</span>
                    </button>
                  </div>
                  <p>{{ conteudo.texto }}</p>
                  @for (exemplo of conteudo.exemplos; track exemplo.id) {
                    <div class="exemplo">
                      <h4>{{ exemplo.titulo }}</h4>
                      @if (exemplo.explicacao) {
                        <p>{{ exemplo.explicacao }}</p>
                      }
                      <pre><code>{{ exemplo.codigo }}</code></pre>
                    </div>
                  }
                </article>
              }
            </section>
          </div>
        } @else {
          <section class="section-container empty-state-box">
            <p class="empty-text">Ainda não há resumos cadastrados para esta tecnologia.</p>
          </section>
        }
      } @else if (carregando()) {
        <div class="empty-state-box" role="status" aria-live="polite">
          <p class="empty-text">Carregando tecnologia...</p>
        </div>
      } @else if (naoEncontrada()) {
        <div class="empty-state-box">
          <h1 class="empty-title">Tecnologia não encontrada</h1>
          <p class="empty-text">Confira o endereço ou explore as tecnologias por categoria.</p>
          <a routerLink="/categorias" class="btn-primary-sm">Ver categorias</a>
        </div>
      } @else {
        <div class="empty-state-box" role="alert">
          <h1 class="empty-title">Não foi possível carregar a tecnologia</h1>
          <p class="empty-text">Verifique sua conexão e tente novamente mais tarde.</p>
          <a routerLink="/categorias" class="btn-primary-sm">Voltar às categorias</a>
        </div>
      }
    </div>
  `,
  styles: `
    .page-container {
      max-width: var(--max-width);
      margin: 0 auto;
      padding: 1.5rem;
    }

    .back-link {
      color: var(--accent-primary);
    }

    .category-hero-card {
      margin-top: 1.5rem;
      padding: 1.5rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
    }

    .category-meta-badge {
      color: var(--accent-primary);
      font-size: 0.85rem;
    }

    .page-title {
      margin: 0.25rem 0;
    }

    .page-version,
    .page-desc,
    .page-summary {
      color: var(--text-secondary);
    }

    .page-summary {
      font-weight: 600;
    }

    .content-layout {
      display: grid;
      grid-template-columns: minmax(12rem, 0.28fr) 1fr;
      gap: 1.5rem;
      align-items: start;
    }

    .content-menu {
      position: sticky;
      top: 1rem;
      margin-top: 2rem;
      padding: 1rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
    }

    .content-menu h2 {
      margin: 0 0 0.75rem;
      font-size: 1rem;
    }

    .content-menu ul {
      display: grid;
      gap: 0.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .content-menu a {
      color: var(--accent-primary);
      text-decoration: none;
    }

    .content-menu a:hover {
      text-decoration: underline;
    }

    .section-container {
      min-width: 0;
      padding: 2rem 0;
    }

    .assunto {
      margin-top: 1.5rem;
      padding: 1.5rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      scroll-margin-top: 1rem;
    }

    .assunto p {
      margin-top: 0.5rem;
      color: var(--text-secondary);
      white-space: pre-wrap;
    }

    .assunto-topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .assunto-topo h3 {
      margin: 0;
    }

    .btn-favorito {
      flex: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2.25rem;
      height: 2.25rem;
      padding: 0;
      background: transparent;
      color: var(--text-secondary);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
    }

    .btn-favorito:hover {
      color: var(--accent-primary);
      border-color: var(--accent-primary);
    }

    .btn-favorito.ativo {
      color: var(--accent-primary);
      border-color: var(--accent-primary);
    }

    .exemplo {
      margin-top: 1.25rem;
    }

    pre {
      margin-top: 0.5rem;
      padding: 1rem;
      overflow-x: auto;
      background: var(--bg-code);
      border-radius: var(--radius-sm);
      font-family: var(--font-mono);
    }

    @media (max-width: 720px) {
      .content-layout {
        grid-template-columns: 1fr;
        gap: 0;
      }

      .content-menu {
        position: static;
      }
    }
  `,
})
export class TecnologiaComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly tecnologiasService = inject(TecnologiasService);
  private readonly favoritosService = inject(FavoritosService);

  private readonly estado = toSignal(
    this.route.paramMap.pipe(
      switchMap((params) => {
        const slug = params.get('slug');
        if (!slug) return of<EstadoTecnologia>({ tipo: 'nao-encontrada' });

        return this.tecnologiasService.buscarPorSlug(slug).pipe(
          map((tecnologia): EstadoTecnologia => ({ tipo: 'carregado', tecnologia })),
          startWith(ESTADO_CARREGANDO),
          catchError((error: unknown) =>
            of<EstadoTecnologia>({
              tipo:
                error instanceof HttpErrorResponse && error.status === 404
                  ? 'nao-encontrada'
                  : 'erro',
            }),
          ),
        );
      }),
    ),
    { initialValue: ESTADO_CARREGANDO },
  );

  readonly tecnologia = computed(() => {
    const estado = this.estado();
    return estado.tipo === 'carregado' ? estado.tecnologia : null;
  });
  readonly carregando = computed(() => this.estado().tipo === 'carregando');
  readonly naoEncontrada = computed(() => this.estado().tipo === 'nao-encontrada');

  protected ehFavorito(conteudoId: string): boolean {
    return this.favoritosService.ehFavorito(conteudoId);
  }

  protected alternarFavorito(conteudoId: string): void {
    // Sem sessão o service já redireciona para /login.
    const erro = () => undefined;
    if (this.favoritosService.ehFavorito(conteudoId)) {
      this.favoritosService.remover(conteudoId).subscribe({ error: erro });
    } else {
      this.favoritosService.favoritar(conteudoId).subscribe({ error: erro });
    }
  }
}
