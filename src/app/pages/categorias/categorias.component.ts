import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Categoria, Tecnologia } from '../../core/models/models';
import { CategoriasService } from '../../core/services/categorias.service';
import { TecnologiasService } from '../../core/services/tecnologias.service';
import { CardCategoriaComponent } from '../../shared/card-categoria/card-categoria.component';
import { CardTecnologiaComponent } from '../../shared/card-tecnologia/card-tecnologia.component';

type EstadoDetalhe = 'carregando' | 'ok' | 'nao-encontrada' | 'erro';

@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [RouterLink, CardCategoriaComponent, CardTecnologiaComponent],
  template: `
    <div class="page-container">
      @if (slug()) {
        @switch (estadoDetalhe()) {
          @case ('carregando') {
            <div class="empty-state-box" role="status" aria-live="polite">
              <div class="pesquisa-spinner" aria-hidden="true"></div>
              <p class="empty-text">Carregando categoria...</p>
            </div>
          }
          @case ('erro') {
            <div class="empty-state-box" role="alert">
              <h1 class="empty-title">Não foi possível carregar a categoria</h1>
              <p class="empty-text">{{ erroTela() }}</p>
              <button type="button" class="btn-primary-sm" (click)="tentarNovamente()">
                Tentar novamente
              </button>
              <a routerLink="/categorias" class="back-link">Ver todas as categorias</a>
            </div>
          }
          @case ('nao-encontrada') {
            <div class="empty-state-box">
              <h1 class="empty-title">Categoria não encontrada</h1>
              <a routerLink="/categorias" class="btn-primary-sm">Ver todas as categorias</a>
            </div>
          }
          @default {
            @if (categoriaSelecionada(); as categoria) {
              <div class="page-header-nav">
                <a routerLink="/categorias" class="back-link">Todas as categorias</a>
              </div>
              <div class="category-hero-card">
                <div class="category-meta-badge">Categoria</div>
                <h1 class="page-title">{{ categoria.nome }}</h1>
                <p class="page-desc">{{ categoria.descricao }}</p>
              </div>

              <section class="section-container">
                <div class="section-header">
                  <div>
                    <h2 class="section-title">Tecnologias em {{ categoria.nome }}</h2>
                    <p class="section-subtitle">
                      {{ tecnologiasDaCategoria().length }}
                      {{ tecnologiasDaCategoria().length === 1 ? 'tecnologia cadastrada' : 'tecnologias cadastradas' }}
                    </p>
                  </div>
                </div>

                @if (tecnologiasIndisponiveis()) {
                  <div class="empty-state-box" role="alert">
                    <h3 class="empty-title">Não foi possível carregar as tecnologias</h3>
                    <p class="empty-text">Recarregue a página para tentar novamente.</p>
                  </div>
                } @else if (tecnologiasDaCategoria().length) {
                  <div class="tech-grid">
                    @for (tecnologia of tecnologiasDaCategoria(); track tecnologia.id) {
                      <app-card-tecnologia [tecnologia]="tecnologia" />
                    }
                  </div>
                } @else {
                  <div class="empty-state-box">
                    <h3 class="empty-title">Nenhuma tecnologia nesta categoria ainda</h3>
                    <p class="empty-text">Novos resumos para esta área estão sendo preparados.</p>
                    <a routerLink="/categorias" class="btn-primary-sm">Explorar categorias</a>
                  </div>
                }
              </section>
            }
          }
        }
      } @else {
        <div class="page-header">
          <div class="hero-kicker">Estrutura de conteúdo</div>
          <h1 class="page-title">Categorias de conhecimento</h1>
          <p class="page-desc">Explore as tecnologias organizadas por categoria.</p>
        </div>

        @if (categorias().length) {
          @if (erroLista(); as mensagem) {
            <p class="form-alert-error" role="alert">
              Não foi possível atualizar a lista. {{ mensagem }}
              <button type="button" class="btn-ghost-sm" (click)="tentarNovamente()">Tentar novamente</button>
            </p>
          }
          @if (tecnologiasIndisponiveis()) {
            <p class="form-alert-error" role="alert">
              Não foi possível carregar a contagem de tecnologias por categoria.
            </p>
          }
          <div class="cat-grid main-categories-grid">
            @for (categoria of categorias(); track categoria.id) {
              <app-card-categoria
                [categoria]="categoria"
                [quantidadeTecnologias]="contarTecnologias(categoria)"
              />
            }
          </div>
        } @else if (carregandoLista()) {
          <div class="empty-state-box" role="status" aria-live="polite">
            <div class="pesquisa-spinner" aria-hidden="true"></div>
            <p class="empty-text">Carregando categorias...</p>
          </div>
        } @else if (erroLista(); as mensagem) {
          <div class="empty-state-box" role="alert">
            <h2 class="empty-title">Não foi possível carregar as categorias</h2>
            <p class="empty-text">{{ mensagem }}</p>
            <button type="button" class="btn-primary-sm" (click)="tentarNovamente()">
              Tentar novamente
            </button>
          </div>
        } @else {
          <div class="empty-state-box">
            <p class="empty-text">Ainda não há categorias cadastradas.</p>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .page-container {
      max-width: var(--max-width);
      margin: 0 auto;
      padding: 1.5rem 1.5rem 3rem;
    }

    .page-header {
      margin-bottom: 2rem;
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
      font-size: clamp(1.75rem, 4vw, 2.25rem);
      line-height: 1.2;
    }

    .page-desc {
      color: var(--text-secondary);
    }

    .section-container {
      padding: 2rem 0 0;
    }

    app-card-categoria,
    app-card-tecnologia {
      display: grid;
      min-width: 0;
    }
  `,
})
export class CategoriasComponent {
  private readonly api = inject(CategoriasService);
  private readonly tecnologiasApi = inject(TecnologiasService);
  private readonly route = inject(ActivatedRoute);
  private requisicao = 0;

  /** `null` quando a API falhou: a tela mostra o aviso em vez de "nenhuma tecnologia". */
  private readonly tecnologias = toSignal(
    this.tecnologiasApi.listar().pipe(catchError(() => of(null))),
    { initialValue: [] as Tecnologia[] | null },
  );

  readonly slug = signal<string | null>(this.route.snapshot.paramMap.get('slug'));

  // Lista (/categorias)
  readonly categorias = this.api.categorias;
  readonly carregandoLista = this.api.carregando;
  readonly erroLista = this.api.erro;

  // Detalhe (/categorias/:slug)
  readonly categoriaSelecionada = signal<Categoria | null>(null);
  readonly estadoDetalhe = signal<EstadoDetalhe>('carregando');
  readonly erroTela = signal('');
  readonly tecnologiasIndisponiveis = computed(() => this.tecnologias() === null);
  readonly tecnologiasDaCategoria = computed(() => {
    const categoria = this.categoriaSelecionada();
    const tecnologias = this.tecnologias() ?? [];
    return categoria
      ? tecnologias.filter((tecnologia) => tecnologia.categoriaId === categoria.id)
      : [];
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.slug.set(params.get('slug'));
      void this.carregarTela();
    });
  }

  contarTecnologias(categoria: Categoria): number {
    return (this.tecnologias() ?? []).filter(
      (tecnologia) => tecnologia.categoriaId === categoria.id,
    ).length;
  }

  tentarNovamente(): void {
    void this.carregarTela();
  }

  private async carregarTela(): Promise<void> {
    const slug = this.slug();
    if (!slug) {
      await this.api.carregar();
      return;
    }

    const requisicao = ++this.requisicao;
    this.categoriaSelecionada.set(null);
    this.estadoDetalhe.set('carregando');
    try {
      const categoria = await this.api.buscarPorSlug(slug);
      if (requisicao !== this.requisicao) return;
      this.categoriaSelecionada.set(categoria);
      this.estadoDetalhe.set(categoria ? 'ok' : 'nao-encontrada');
    } catch (error) {
      if (requisicao !== this.requisicao) return;
      this.erroTela.set(error instanceof Error ? error.message : 'Tente novamente em instantes.');
      this.estadoDetalhe.set('erro');
    }
  }
}
