import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { DadosService } from '../../core/services/dados.service';
import { CardCategoriaComponent } from '../../shared/card-categoria/card-categoria.component';
import { CardTecnologiaComponent } from '../../shared/card-tecnologia/card-tecnologia.component';

@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [RouterLink, CardCategoriaComponent, CardTecnologiaComponent],
  template: `
    <div class="page-container">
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

          @if (tecnologiasDaCategoria().length) {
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
      } @else if (slug()) {
        <div class="empty-state-box">
          <h1 class="empty-title">Categoria não encontrada</h1>
          <a routerLink="/categorias" class="btn-primary-sm">Ver todas as categorias</a>
        </div>
      } @else {
        <div class="page-header">
          <div class="hero-kicker">Estrutura de conteúdo</div>
          <h1 class="page-title">Categorias de conhecimento</h1>
          <p class="page-desc">Explore as tecnologias organizadas por categoria.</p>
        </div>

        @if (categorias().length) {
          <div class="cat-grid main-categories-grid">
            @for (categoria of categorias(); track categoria.id) {
              <app-card-categoria
                [categoria]="categoria"
                [quantidadeTecnologias]="contarTecnologias(categoria.id)"
              />
            }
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
  private readonly dados = inject(DadosService);
  private readonly route = inject(ActivatedRoute);

  readonly categorias = toSignal(this.dados.categorias$, {
    initialValue: this.dados.getCategorias(),
  });
  private readonly tecnologias = toSignal(this.dados.tecnologias$, {
    initialValue: this.dados.getTecnologias(),
  });
  readonly slug = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('slug'))),
    { initialValue: this.route.snapshot.paramMap.get('slug') },
  );
  readonly categoriaSelecionada = computed(
    () => this.categorias().find((categoria) => categoria.slug === this.slug()) ?? null,
  );
  readonly tecnologiasDaCategoria = computed(() => {
    const categoria = this.categoriaSelecionada();
    return categoria
      ? this.tecnologias().filter((tecnologia) => tecnologia.categoriaId === categoria.id)
      : [];
  });

  contarTecnologias(categoriaId: string): number {
    return this.tecnologias().filter((tecnologia) => tecnologia.categoriaId === categoriaId).length;
  }
}
