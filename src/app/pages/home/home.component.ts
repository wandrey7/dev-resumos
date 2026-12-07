import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CategoriasService } from '../../core/services/categorias.service';
import { Observable, catchError, map, of, startWith } from 'rxjs';
import { Tecnologia } from '../../core/models/models';
import { DadosService } from '../../core/services/dados.service';
import { TecnologiasService } from '../../core/services/tecnologias.service';
import { CardCategoriaComponent } from '../../shared/card-categoria/card-categoria.component';
import { CardTecnologiaComponent } from '../../shared/card-tecnologia/card-tecnologia.component';

type EstadoListaTecnologias =
  { tipo: 'carregando' } | { tipo: 'carregado'; tecnologias: Tecnologia[] } | { tipo: 'erro' };

const LISTA_CARREGANDO: EstadoListaTecnologias = { tipo: 'carregando' };
const LISTA_COM_ERRO: EstadoListaTecnologias = { tipo: 'erro' };

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, CardCategoriaComponent, CardTecnologiaComponent],
  template: `
    <div class="page-home">
      <section class="hero-section">
        <div class="hero-content">
          <div class="hero-kicker">Guia de consulta rápida · Cheat sheets</div>
          <h1 class="hero-title">Consulte uma tecnologia</h1>
          <p class="hero-subtitle">
            Encontre sintaxes, assuntos e exemplos de código para acelerar seus estudos e projetos.
          </p>

          <form class="hero-search-form" (submit)="executarBusca($event)">
            <div class="search-input-wrapper">
              <svg
                class="search-icon"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input
                type="search"
                class="hero-search-input"
                [value]="termoBusca()"
                (input)="atualizarTermo($event)"
                placeholder="Pesquisar tecnologia, sintaxe ou assunto..."
                autocomplete="off"
              />
              <button type="submit" class="btn-search-action">Buscar</button>
            </div>
          </form>

          <div class="hero-cat-bar">
            <span class="cat-bar-label">Categorias principais:</span>
            <div class="cat-bar-links">
              @for (categoria of categoriasDestaque(); track categoria.id) {
                <a [routerLink]="['/categorias', categoria.slug]" class="cat-chip-link">
                  {{ categoria.nome }}
                </a>
              }
              <a routerLink="/categorias" class="cat-chip-link view-all">Ver todas →</a>
            </div>
          </div>
        </div>
      </section>

      <section class="section-container">
        <div class="section-header">
          <div>
            <h2 class="section-title">Tecnologias populares</h2>
            <p class="section-subtitle">Acesse rapidamente os resumos mais consultados.</p>
          </div>
          <a routerLink="/categorias" class="link-more">Ver categorias</a>
        </div>
        @let populares = estadoPopulares();
        @if (populares.tipo === 'carregando') {
          <p class="home-list-state" role="status">Carregando tecnologias populares...</p>
        } @else if (populares.tipo === 'erro') {
          <p class="home-list-state home-list-error" role="alert">
            Não foi possível carregar as tecnologias populares. Tente novamente mais tarde.
          </p>
        } @else if (populares.tecnologias.length) {
          <div class="tech-grid">
            @for (tecnologia of populares.tecnologias; track tecnologia.id) {
              <app-card-tecnologia [tecnologia]="tecnologia" />
            }
          </div>
        } @else {
          <p class="home-list-state">Nenhuma tecnologia popular disponível.</p>
        }
      </section>

      <section class="section-container">
        <div class="section-header">
          <div>
            <h2 class="section-title">Tecnologias recentes</h2>
            <p class="section-subtitle">Confira as tecnologias adicionadas mais recentemente.</p>
          </div>
          <a routerLink="/categorias" class="link-more">Ver categorias</a>
        </div>
        @let recentes = estadoRecentes();
        @if (recentes.tipo === 'carregando') {
          <p class="home-list-state" role="status">Carregando tecnologias recentes...</p>
        } @else if (recentes.tipo === 'erro') {
          <p class="home-list-state home-list-error" role="alert">
            Não foi possível carregar as tecnologias recentes. Tente novamente mais tarde.
          </p>
        } @else if (recentes.tecnologias.length) {
          <div class="tech-grid">
            @for (tecnologia of recentes.tecnologias; track tecnologia.id) {
              <app-card-tecnologia [tecnologia]="tecnologia" />
            }
          </div>
        } @else {
          <p class="home-list-state">Nenhuma tecnologia recente disponível.</p>
        }
      </section>

      <section class="section-container section-categorias-preview">
        <div class="section-header">
          <div>
            <h2 class="section-title">Navegue por categoria</h2>
            <p class="section-subtitle">Explore os resumos por área de conhecimento.</p>
          </div>
          <a routerLink="/categorias" class="link-more">Todas as categorias →</a>
        </div>
        @let catalogo = estadoCatalogo();
        @if (catalogo.tipo === 'carregando') {
          <p class="home-list-state" role="status">Carregando tecnologias por categoria...</p>
        } @else if (catalogo.tipo === 'erro') {
          <p class="home-list-state home-list-error" role="alert">
            Não foi possível carregar as tecnologias por categoria. Tente novamente mais tarde.
          </p>
        } @else {
          <div class="cat-grid">
            @for (grupo of categoriasComTecnologias(); track grupo.categoria.id) {
              <app-card-categoria
                [categoria]="grupo.categoria"
                [quantidadeTecnologias]="grupo.tecnologias.length"
              />
            }
          </div>
          @for (grupo of categoriasComTecnologias(); track grupo.categoria.id) {
            @if (grupo.tecnologias.length) {
              <div class="tecnologias-categoria" [attr.data-categoria]="grupo.categoria.slug">
                <h3 class="tecnologias-categoria-titulo">{{ grupo.categoria.nome }}</h3>
                <div class="tech-grid">
                  @for (tecnologia of grupo.tecnologias; track tecnologia.id) {
                    <app-card-tecnologia [tecnologia]="tecnologia" />
                  }
                </div>
              </div>
            }
          }
        }
      </section>
    </div>
  `,
  styles: `
    .tecnologias-categoria {
      margin-top: 2rem;
    }

    .tecnologias-categoria-titulo {
      font-size: 1.2rem;
      margin-bottom: 1rem;
    }

    .home-list-state {
      padding: 1rem;
      color: var(--text-secondary);
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
    }

    .home-list-error {
      color: #fca5a5;
    }
  `,
})
export class HomeComponent {
  private readonly dados = inject(DadosService);
  private readonly categoriasApi = inject(CategoriasService);
  private readonly router = inject(Router);
  private readonly tecnologiasService = inject(TecnologiasService);

  readonly termoBusca = signal('');
  readonly categorias = toSignal(this.dados.categorias$, {
    initialValue: this.dados.getCategorias(),
  });
  readonly estadoPopulares = toSignal(
    this.carregarEstado(this.tecnologiasService.listarPopulares()),
    { initialValue: LISTA_CARREGANDO },
  );
  readonly estadoRecentes = toSignal(
    this.carregarEstado(this.tecnologiasService.listarRecentes()),
    { initialValue: LISTA_CARREGANDO },
  );
  readonly estadoCatalogo = toSignal(
    this.carregarEstado(this.tecnologiasService.listar()),
    { initialValue: LISTA_CARREGANDO },
  );
  readonly categoriasDestaque = computed(() => this.categorias().slice(0, 4));
  readonly categoriasComTecnologias = computed(() => {
    const catalogo = this.estadoCatalogo();
    const tecnologias = catalogo.tipo === 'carregado' ? catalogo.tecnologias : [];
    return this.categorias().map((categoria) => ({
      categoria,
      tecnologias: tecnologias.filter(
        (tecnologia) => tecnologia.categoriaId === categoria.id,
      ),
    }));
  });

  constructor() {
    void this.categoriasApi.carregar();
  }

  private carregarEstado(requisicao: Observable<Tecnologia[]>): Observable<EstadoListaTecnologias> {
    return requisicao.pipe(
      map((tecnologias): EstadoListaTecnologias => ({ tipo: 'carregado', tecnologias })),
      startWith(LISTA_CARREGANDO),
      catchError(() => of(LISTA_COM_ERRO)),
    );
  }

  atualizarTermo(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.termoBusca.set(event.target.value);
    }
  }

  executarBusca(event: Event): void {
    event.preventDefault();
    const termo = this.termoBusca().trim();
    void this.router.navigate(['/pesquisa'], {
      queryParams: termo ? { q: termo } : {},
    });
  }
}
