import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { DadosService } from '../../core/services/dados.service';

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
        <div class="category-hero-card">
          @if (tecnologia.categoriaNome) {
            <div class="category-meta-badge">{{ tecnologia.categoriaNome }}</div>
          }
          <h1 class="page-title">{{ tecnologia.nome }}</h1>
          @if (tecnologia.versao) {
            <p class="page-desc">Versão: {{ tecnologia.versao }}</p>
          }
          <p class="page-desc">{{ tecnologia.resumo || tecnologia.descricao }}</p>
        </div>

        <section class="section-container">
          <h2 class="section-title">Resumos e sintaxes</h2>
          @for (assunto of assuntos(); track assunto.conteudo.id) {
            <article class="assunto" [id]="assunto.conteudo.slug">
              <h3>{{ assunto.conteudo.titulo }}</h3>
              <p>{{ assunto.conteudo.texto }}</p>
              @for (exemplo of assunto.exemplos; track exemplo.id) {
                <div class="exemplo">
                  <h4>{{ exemplo.titulo }}</h4>
                  @if (exemplo.explicacao) {
                    <p>{{ exemplo.explicacao }}</p>
                  }
                  <pre><code>{{ exemplo.codigo }}</code></pre>
                </div>
              }
            </article>
          } @empty {
            <div class="empty-state-box">
              <p class="empty-text">Ainda não há resumos cadastrados para esta tecnologia.</p>
            </div>
          }
        </section>
      } @else {
        <div class="empty-state-box">
          <h1 class="empty-title">Tecnologia não encontrada</h1>
          <p class="empty-text">Confira o endereço ou explore as tecnologias por categoria.</p>
          <a routerLink="/categorias" class="btn-primary-sm">Ver categorias</a>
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

    .page-desc {
      color: var(--text-secondary);
    }

    .section-container {
      padding: 2rem 0;
    }

    .assunto {
      margin-top: 1.5rem;
      padding: 1.5rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
    }

    .assunto p {
      margin-top: 0.5rem;
      color: var(--text-secondary);
      white-space: pre-wrap;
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
  `,
})
export class TecnologiaComponent {
  private readonly dados = inject(DadosService);
  private readonly route = inject(ActivatedRoute);

  private readonly slug = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('slug'))),
    { initialValue: this.route.snapshot.paramMap.get('slug') },
  );
  private readonly tecnologias = toSignal(this.dados.tecnologias$, {
    initialValue: this.dados.getTecnologias(),
  });
  private readonly conteudos = toSignal(this.dados.conteudos$, {
    initialValue: this.dados.getConteudos(),
  });
  private readonly exemplos = toSignal(this.dados.exemplos$, {
    initialValue: this.dados.getExemplos(),
  });

  readonly tecnologia = computed(() => {
    const slug = this.slug()?.toLowerCase();
    return this.tecnologias().find((item) => item.slug.toLowerCase() === slug);
  });

  readonly assuntos = computed(() => {
    const tecnologia = this.tecnologia();
    if (!tecnologia) return [];
    return this.conteudos()
      .filter((conteudo) => conteudo.tecnologiaId === tecnologia.id)
      .sort((a, b) => a.ordem - b.ordem)
      .map((conteudo) => ({
        conteudo,
        exemplos: this.exemplos().filter((exemplo) => exemplo.conteudoId === conteudo.id),
      }));
  });
}
