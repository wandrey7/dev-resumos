import {
  AfterViewChecked,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { DadosService } from '../../core/services/dados.service';
import { AuthService } from '../../core/services/auth.service';
import { CategoriasService } from '../../core/services/categorias.service';
import { ConteudosService } from '../../core/services/conteudos.service';
import { ExemplosService } from '../../core/services/exemplos.service';
import { TecnologiasService } from '../../core/services/tecnologias.service';
import { textoObrigatorioValidator } from '../../core/validators';
import {
  Categoria,
  Conteudo,
  DadosConteudo,
  DadosExemploCodigo,
  DadosTecnologia,
  ExemploCodigo,
  Tecnologia,
  Usuario,
} from '../../core/models/models';

type SecaoAdmin = 'inicio' | 'usuarios' | 'tecnologias' | 'categorias' | 'conteudos' | 'exemplos';
type TipoItemAdmin = 'tecnologia' | 'categoria' | 'conteudo' | 'exemplo' | 'usuario';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="admin-wrapper">
      <!-- Barra Lateral do Painel Admin -->
      <aside class="admin-sidebar">
        <div class="admin-sidebar-header">
          <span class="logo-badge">DR</span>
          <div>
            <div class="admin-brand-title">DevResumos</div>
            <div class="admin-brand-badge">PAINEL ADMINISTRATIVO</div>
          </div>
        </div>

        <nav class="admin-nav" aria-label="Menu administrativo">
          <button
            type="button"
            class="admin-nav-item"
            [class.active]="secaoAtiva === 'inicio'"
            (click)="mudarSecao('inicio')"
          >
            <span class="nav-icon">📊</span>
            <span>Visão geral</span>
          </button>

          <button
            type="button"
            class="admin-nav-item"
            [class.active]="secaoAtiva === 'tecnologias'"
            (click)="mudarSecao('tecnologias')"
          >
            <span class="nav-icon">💻</span>
            <span>Tecnologias</span>
            <span class="badge-count">{{ tecnologias.length }}</span>
          </button>

          <button
            type="button"
            class="admin-nav-item"
            [class.active]="secaoAtiva === 'categorias'"
            (click)="mudarSecao('categorias')"
          >
            <span class="nav-icon">📁</span>
            <span>Categorias</span>
            <span class="badge-count">{{ categorias.length }}</span>
          </button>

          <button
            type="button"
            class="admin-nav-item"
            [class.active]="secaoAtiva === 'conteudos'"
            (click)="mudarSecao('conteudos')"
          >
            <span class="nav-icon">📄</span>
            <span>Conteúdos</span>
            <span class="badge-count">{{ conteudos.length }}</span>
          </button>

          <button
            type="button"
            class="admin-nav-item"
            [class.active]="secaoAtiva === 'exemplos'"
            (click)="mudarSecao('exemplos')"
          >
            <span class="nav-icon">⚡</span>
            <span>Exemplos de Código</span>
            <span class="badge-count">{{ exemplos.length }}</span>
          </button>

          <button
            type="button"
            class="admin-nav-item"
            [class.active]="secaoAtiva === 'usuarios'"
            (click)="mudarSecao('usuarios')"
          >
            <span class="nav-icon">👥</span>
            <span>Usuários</span>
            <span class="badge-count">{{ usuarios.length }}</span>
          </button>

          <div class="admin-nav-divider"></div>

          <button type="button" class="admin-nav-item nav-sair" (click)="sair()">
            <span class="nav-icon">🚪</span>
            <span>Sair do Painel</span>
          </button>
        </nav>

        <div class="admin-user-card" *ngIf="authService.usuarioAtual() as usuario">
          <div class="admin-user-avatar">{{ usuario.nome.substring(0, 1) | uppercase }}</div>
          <div class="admin-user-info">
            <span class="user-fullname">{{ usuario.nome }}</span>
            <span class="user-role-badge">Super Admin</span>
          </div>
        </div>
      </aside>

      <!-- Conteúdo Principal do Painel -->
      <main class="admin-main">
        <!-- Toast de Mensagem de Sucesso -->
        <div *ngIf="mensagemSucesso" class="admin-toast-success" role="status">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>{{ mensagemSucesso }}</span>
          <button type="button" class="toast-close" (click)="mensagemSucesso = ''">✕</button>
        </div>
        <div *ngIf="mensagemErro" class="admin-toast-error" role="alert">
          <span>{{ mensagemErro }}</span>
          <button
            type="button"
            class="toast-close"
            (click)="mensagemErro = ''"
            aria-label="Fechar mensagem"
          >
            ✕
          </button>
        </div>

        <section *ngIf="secaoAtiva === 'inicio'" class="admin-dashboard">
          <header class="admin-dashboard-welcome">
            <div>
              <span class="admin-dashboard-eyebrow">CENTRAL DE CONTROLE</span>
              <h1 class="admin-title">Olá, {{ authService.usuarioAtual()?.nome }} 👋</h1>
              <p class="admin-subtitle">
                Acompanhe o conteúdo e gerencie as principais áreas do DevResumos.
              </p>
            </div>
            <span class="admin-dashboard-date">{{ dataAtual | date: 'longDate' }}</span>
          </header>

          <div class="admin-dashboard-stats" aria-label="Resumo do sistema">
            <article class="admin-stat-card">
              <span class="admin-stat-icon">💻</span>
              <span class="admin-stat-label">Tecnologias</span>
              <strong class="admin-stat-value">{{ tecnologias.length }}</strong>
              <span class="admin-stat-caption">itens cadastrados</span>
            </article>
            <article class="admin-stat-card">
              <span class="admin-stat-icon">📁</span>
              <span class="admin-stat-label">Categorias</span>
              <strong class="admin-stat-value">{{ categorias.length }}</strong>
              <span class="admin-stat-caption">áreas de conteúdo</span>
            </article>
            <article class="admin-stat-card">
              <span class="admin-stat-icon">📄</span>
              <span class="admin-stat-label">Conteúdos</span>
              <strong class="admin-stat-value">{{ conteudos.length }}</strong>
              <span class="admin-stat-caption">resumos publicados</span>
            </article>
            <article class="admin-stat-card">
              <span class="admin-stat-icon">👥</span>
              <span class="admin-stat-label">Usuários</span>
              <strong class="admin-stat-value">{{ usuarios.length }}</strong>
              <span class="admin-stat-caption">{{ totalAdministradores }} administradores</span>
            </article>
          </div>

          <div class="admin-dashboard-grid">
            <section class="admin-dashboard-panel">
              <div class="admin-dashboard-panel-heading">
                <div>
                  <h2>Gerenciar sistema</h2>
                  <p>Acesse uma área para adicionar, editar ou remover registros.</p>
                </div>
              </div>
              <div class="admin-quick-actions">
                <button
                  type="button"
                  class="admin-quick-action"
                  (click)="mudarSecao('tecnologias')"
                >
                  <span class="quick-action-icon">💻</span>
                  <span
                    ><strong>Tecnologias</strong
                    ><small>Organize linguagens e ferramentas</small></span
                  >
                  <span class="quick-action-arrow">→</span>
                </button>
                <button type="button" class="admin-quick-action" (click)="mudarSecao('conteudos')">
                  <span class="quick-action-icon">📄</span>
                  <span><strong>Conteúdos</strong><small>Atualize resumos e assuntos</small></span>
                  <span class="quick-action-arrow">→</span>
                </button>
                <button type="button" class="admin-quick-action" (click)="mudarSecao('exemplos')">
                  <span class="quick-action-icon">⚡</span>
                  <span
                    ><strong>Exemplos de código</strong
                    ><small>Mantenha exemplos práticos</small></span
                  >
                  <span class="quick-action-arrow">→</span>
                </button>
                <button type="button" class="admin-quick-action" (click)="mudarSecao('usuarios')">
                  <span class="quick-action-icon">👥</span>
                  <span
                    ><strong>Usuários e permissões</strong
                    ><small>Gerencie contas e administradores</small></span
                  >
                  <span class="quick-action-arrow">→</span>
                </button>
                <button type="button" class="admin-quick-action" (click)="mudarSecao('categorias')">
                  <span class="quick-action-icon">📁</span>
                  <span
                    ><strong>Categorias</strong><small>Agrupe os assuntos do sistema</small></span
                  >
                  <span class="quick-action-arrow">→</span>
                </button>
              </div>
            </section>

            <section class="admin-dashboard-panel admin-dashboard-recent">
              <div class="admin-dashboard-panel-heading">
                <div>
                  <h2>Contas cadastradas</h2>
                  <p>Visão rápida das contas mais recentes na lista.</p>
                </div>
                <button type="button" class="admin-text-button" (click)="mudarSecao('usuarios')">
                  Ver usuários
                </button>
              </div>
              <div *ngIf="usuarios.length; else semUsuarios" class="admin-recent-users">
                <div *ngFor="let usuario of usuarios.slice(-5).reverse()" class="admin-recent-user">
                  <span class="admin-recent-avatar">{{
                    usuario.nome.substring(0, 1) | uppercase
                  }}</span>
                  <span class="admin-recent-user-info">
                    <strong>{{ usuario.nome }}</strong>
                    <small>{{ usuario.email }}</small>
                  </span>
                  <span class="badge-role" [class.badge-admin]="usuario.perfil === 'admin'">
                    {{ usuario.perfil === 'admin' ? 'Admin' : 'Usuário' }}
                  </span>
                </div>
              </div>
              <ng-template #semUsuarios>
                <p class="admin-dashboard-empty">Ainda não há contas cadastradas.</p>
              </ng-template>
              <div class="admin-dashboard-content-note">
                <span class="admin-stat-icon">🧩</span>
                <span
                  ><strong>{{ exemplos.length }} exemplos de código</strong
                  ><small>associados aos conteúdos do sistema</small></span
                >
              </div>
            </section>
          </div>
          <p class="admin-dashboard-local-note">
            Usuários, categorias, tecnologias, conteúdos e exemplos são sincronizados com o
            servidor.
          </p>
        </section>

        <!-- Cabeçalho da Seção Atual -->
        <header *ngIf="secaoAtiva !== 'inicio'" class="admin-section-header">
          <div>
            <h1 class="admin-title">
              {{ tituloSecao }}
            </h1>
            <p class="admin-subtitle">{{ descricaoSecao }}</p>
          </div>
          <button type="button" class="btn-primary" (click)="abrirModalCriacao()">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            {{ secaoAtiva === 'categorias' ? 'Nova' : 'Novo' }} {{ rotuloItemSingular }}
          </button>
        </header>

        <!-- Barra de Busca da Tabela -->
        <div *ngIf="secaoAtiva !== 'inicio'" class="admin-toolbar">
          <div class="admin-search-wrapper">
            <svg
              class="search-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              class="admin-search-input"
              [(ngModel)]="filtroTabela"
              [placeholder]="'Filtrar ' + rotuloItemPlural.toLowerCase() + '...'"
            />
          </div>
          <span class="admin-items-count">Total: {{ totalItensFiltrados }} registros</span>
        </div>

        <!-- TABELA: TECNOLOGIAS -->
        <p
          *ngIf="secaoAtiva === 'tecnologias' && tecnologiasCarregando"
          class="admin-loading"
          role="status"
        >
          Carregando tecnologias...
        </p>
        <p *ngIf="secaoAtiva === 'tecnologias' && tecnologiasErro" class="admin-error" role="alert">
          {{ tecnologiasErro }}
        </p>
        <div
          *ngIf="secaoAtiva === 'tecnologias' && !tecnologiasCarregando && !tecnologiasErro"
          class="admin-table-card"
          role="region"
          tabindex="0"
          aria-label="Tabela administrativa; use as setas para navegar horizontalmente"
        >
          <table class="admin-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Slug</th>
                <th>Categoria</th>
                <th>Popular</th>
                <th>Recente</th>
                <th class="col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let tec of tecnologiasFiltradas">
                <td class="font-semibold">{{ tec.nome }}</td>
                <td class="code-font">/{{ tec.slug }}</td>
                <td>{{ tec.categoriaNome }}</td>
                <td>
                  <span [class.tag-yes]="tec.popular" [class.tag-no]="!tec.popular">
                    {{ tec.popular ? 'Sim' : 'Não' }}
                  </span>
                </td>
                <td>
                  <span [class.tag-yes]="tec.recente" [class.tag-no]="!tec.recente">
                    {{ tec.recente ? 'Sim' : 'Não' }}
                  </span>
                </td>
                <td class="col-actions">
                  <button
                    type="button"
                    class="btn-action edit"
                    (click)="abrirModalEdicaoTecnologia(tec)"
                    title="Editar"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    class="btn-action delete"
                    (click)="confirmarExclusao('tecnologia', tec.id, tec.nome)"
                    title="Excluir"
                  >
                    Excluir
                  </button>
                </td>
              </tr>
              <tr *ngIf="tecnologiasFiltradas.length === 0">
                <td colspan="6" class="text-center-empty">Nenhuma tecnologia encontrada.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- TABELA: CATEGORIAS -->
        <div *ngIf="secaoAtiva === 'categorias'" class="admin-table-card" role="region" tabindex="0" aria-label="Tabela administrativa; use as setas para navegar horizontalmente">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Slug</th>
                <th>Descrição</th>
                <th class="col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="estadoTabelaCategorias === 'carregando'">
                <td colspan="4" class="text-center-empty" role="status">Carregando categorias...</td>
              </tr>
              <tr *ngIf="estadoTabelaCategorias === 'erro'">
                <td colspan="4" class="text-center-empty" role="alert">
                  {{ categoriasService.erro() }}
                  <button type="button" class="btn-action edit" (click)="recarregarCategorias()">Tentar novamente</button>
                </td>
              </tr>
              <tr *ngFor="let cat of categoriasFiltradas">
                <td class="font-semibold">{{ cat.nome }}</td>
                <td class="code-font">{{ cat.slug }}</td>
                <td class="text-desc-cell">{{ cat.descricao }}</td>
                <td class="col-actions">
                  <button
                    type="button"
                    class="btn-action edit"
                    (click)="abrirModalEdicaoCategoria(cat)"
                    title="Editar"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    class="btn-action delete"
                    (click)="confirmarExclusao('categoria', cat.id, cat.nome)"
                    title="Excluir"
                  >
                    Excluir
                  </button>
                </td>
              </tr>
              <tr *ngIf="estadoTabelaCategorias === 'vazio'">
                <td colspan="4" class="text-center-empty">Nenhuma categoria cadastrada ainda. Use "Nova Categoria" para criar a primeira.</td>
              </tr>
              <tr *ngIf="estadoTabelaCategorias === 'filtro-vazio'">
                <td colspan="4" class="text-center-empty">Nenhuma categoria encontrada para o filtro informado.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- TABELA: CONTEÚDOS -->
        <p
          *ngIf="secaoAtiva === 'conteudos' && conteudosCarregando"
          class="admin-loading"
          role="status"
        >
          Carregando conteúdos...
        </p>
        <p *ngIf="secaoAtiva === 'conteudos' && conteudosErro" class="admin-error" role="alert">
          {{ conteudosErro }}
        </p>
        <div
          *ngIf="secaoAtiva === 'conteudos' && !conteudosCarregando && !conteudosErro"
          class="admin-table-card"
          role="region"
          tabindex="0"
          aria-label="Tabela administrativa; use as setas para navegar horizontalmente"
        >
          <table class="admin-table">
            <thead>
              <tr>
                <th>Título</th>
                <th>Tecnologia</th>
                <th>Ordem</th>
                <th>Texto Resumido</th>
                <th class="col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let cnt of conteudosFiltrados">
                <td class="font-semibold">{{ cnt.titulo }}</td>
                <td>{{ obterNomeTecnologia(cnt.tecnologiaId) }}</td>
                <td class="code-font">{{ cnt.ordem }}</td>
                <td class="text-desc-cell">{{ cnt.texto }}</td>
                <td class="col-actions">
                  <button
                    type="button"
                    class="btn-action edit"
                    (click)="abrirModalEdicaoConteudo(cnt)"
                    title="Editar"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    class="btn-action delete"
                    (click)="confirmarExclusao('conteudo', cnt.id, cnt.titulo)"
                    title="Excluir"
                  >
                    Excluir
                  </button>
                </td>
              </tr>
              <tr *ngIf="conteudosFiltrados.length === 0">
                <td colspan="5" class="text-center-empty">Nenhum conteúdo encontrado.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- TABELA: EXEMPLOS DE CÓDIGO -->
        <p
          *ngIf="secaoAtiva === 'exemplos' && exemplosCarregando"
          class="admin-loading"
          role="status"
        >
          Carregando exemplos...
        </p>
        <p *ngIf="secaoAtiva === 'exemplos' && exemplosErro" class="admin-error" role="alert">
          {{ exemplosErro }}
        </p>
        <div
          *ngIf="secaoAtiva === 'exemplos' && !exemplosCarregando && !exemplosErro"
          class="admin-table-card"
          role="region"
          tabindex="0"
          aria-label="Tabela administrativa; use as setas para navegar horizontalmente"
        >
          <table class="admin-table">
            <thead>
              <tr>
                <th>Título</th>
                <th>Linguagem</th>
                <th>Conteúdo Associado</th>
                <th>Ordem</th>
                <th>Código (Prévia)</th>
                <th class="col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let ex of exemplosFiltrados">
                <td class="font-semibold">{{ ex.titulo }}</td>
                <td>
                  <span class="lang-tag">{{ ex.linguagem | uppercase }}</span>
                </td>
                <td>{{ obterTituloConteudo(ex.conteudoId) }}</td>
                <td class="code-font">{{ ex.ordem ?? 0 }}</td>
                <td class="code-preview-cell">
                  <code>{{ ex.codigo.split('\\n')[0] }}</code>
                </td>
                <td class="col-actions">
                  <button
                    type="button"
                    class="btn-action edit"
                    (click)="abrirModalEdicaoExemplo(ex)"
                    title="Editar"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    class="btn-action delete"
                    (click)="confirmarExclusao('exemplo', ex.id, ex.titulo)"
                    title="Excluir"
                  >
                    Excluir
                  </button>
                </td>
              </tr>
              <tr *ngIf="exemplosFiltrados.length === 0">
                <td colspan="6" class="text-center-empty">Nenhum exemplo encontrado.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- TABELA: USUÁRIOS -->
        <div *ngIf="secaoAtiva === 'usuarios'" class="admin-table-card" role="region" tabindex="0" aria-label="Tabela administrativa; use as setas para navegar horizontalmente">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Criado em</th>
                <th class="col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let usr of usuariosFiltrados">
                <td class="font-semibold">{{ usr.nome }}</td>
                <td>{{ usr.email }}</td>
                <td>
                  <span class="badge-role" [class.badge-admin]="usr.perfil === 'admin'">
                    {{ usr.perfil === 'admin' ? 'Administrador' : 'Usuário' }}
                  </span>
                </td>
                <td class="code-font">{{ usr.criadoEm }}</td>
                <td class="col-actions">
                  <button
                    type="button"
                    class="btn-action edit"
                    (click)="abrirModalEdicaoUsuario(usr)"
                    title="Editar"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    class="btn-action delete"
                    (click)="confirmarExclusao('usuario', usr.id, usr.nome)"
                    title="Excluir"
                  >
                    Excluir
                  </button>
                </td>
              </tr>
              <tr *ngIf="usuariosFiltrados.length === 0">
                <td colspan="5" class="text-center-empty">Nenhum usuário encontrado.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>
    </div>

    <!-- MODAL REATIVO DE FORMULÁRIO -->
    <div *ngIf="modalAberto" class="admin-modal-backdrop" (click)="fecharModal()">
      <div #adminDialog class="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title" tabindex="-1" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3 id="admin-modal-title" class="modal-title">{{ editandoId ? 'Editar' : 'Novo' }} {{ rotuloItemSingular }}</h3>
          <button type="button" class="modal-close" aria-label="Fechar formulário" (click)="fecharModal()">✕</button>
        </div>

        <!-- FORMULÁRIO TECNOLOGIAS -->
        <form
          *ngIf="secaoAtiva === 'tecnologias'"
          [formGroup]="formTecnologia"
          (ngSubmit)="salvarTecnologia()"
          class="modal-form"
          novalidate
        >
          <div class="form-group">
            <label class="form-label" for="tec-nome">Nome *</label>
            <input
              id="tec-nome"
              type="text"
              formControlName="nome"
              class="form-input"
              placeholder="Ex: Kotlin"
            />
            <div *ngIf="isFormInvalido(formTecnologia, 'nome')" class="field-error-text">
              O nome é obrigatório.
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="tec-categoria">Categoria *</label>
            <select id="tec-categoria" formControlName="categoriaId" class="form-input">
              <option *ngFor="let cat of categoriasTecnologia" [value]="cat.id">
                {{ cat.nome }}
              </option>
            </select>
            <div *ngIf="isFormInvalido(formTecnologia, 'categoriaId')" class="field-error-text">
              Selecione uma categoria.
            </div>
            <div *ngIf="categoriasTecnologiaErro" class="field-error-text">
              {{ categoriasTecnologiaErro }}
            </div>
            <div
              *ngIf="
                !categoriasCarregando &&
                !categoriasTecnologiaErro &&
                categoriasTecnologia.length === 0
              "
              class="field-error-text"
            >
              Nenhuma categoria disponível. Não é possível cadastrar tecnologias até carregar
              categorias válidas.
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="tec-descricao">Descrição *</label>
            <textarea
              id="tec-descricao"
              formControlName="descricao"
              class="form-textarea"
              rows="3"
              placeholder="Breve resumo da tecnologia"
            ></textarea>
            <div *ngIf="isFormInvalido(formTecnologia, 'descricao')" class="field-error-text">
              A descrição é obrigatória.
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="tec-resumo">Resumo</label>
            <textarea
              id="tec-resumo"
              formControlName="resumo"
              class="form-textarea"
              rows="2"
              placeholder="Resumo exibido na página da tecnologia"
            ></textarea>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="tec-versao">Versão</label>
              <input
                id="tec-versao"
                type="text"
                formControlName="versao"
                class="form-input"
                placeholder="Ex: 22"
              />
            </div>
            <div class="form-group">
              <label class="form-label" for="tec-icone">Ícone</label>
              <input
                id="tec-icone"
                type="text"
                formControlName="icone"
                class="form-input"
                placeholder="Ex: code"
              />
            </div>
          </div>

          <div class="form-row-checkboxes">
            <label class="checkbox-label">
              <input type="checkbox" formControlName="popular" />
              <span>Marcar como Popular</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" formControlName="recente" />
              <span>Marcar como Recente</span>
            </label>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-ghost-sm" (click)="fecharModal()">Cancelar</button>
            <button
              type="submit"
              class="btn-primary"
              [disabled]="tecnologiaSalvando || categoriasTecnologia.length === 0"
            >
              {{ tecnologiaSalvando ? 'Salvando...' : 'Salvar Tecnologia' }}
            </button>
          </div>
        </form>

        <!-- FORMULÁRIO CATEGORIAS -->
        <form
          *ngIf="secaoAtiva === 'categorias'"
          [formGroup]="formCategoria"
          (ngSubmit)="salvarCategoria()"
          class="modal-form"
          novalidate
        >
          <div class="form-group">
            <label class="form-label" for="cat-nome">Nome da Categoria *</label>
            <input
              id="cat-nome"
              type="text"
              formControlName="nome"
              class="form-input"
              placeholder="Ex: DevOps & Cloud"
            />
            <div *ngIf="isFormInvalido(formCategoria, 'nome')" class="field-error-text">
              {{
                formCategoria.get('nome')?.hasError('maxlength')
                  ? 'O nome deve ter no máximo 80 caracteres.'
                  : 'O nome da categoria é obrigatório.'
              }}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="cat-descricao">Descrição</label>
            <textarea
              id="cat-descricao"
              formControlName="descricao"
              class="form-textarea"
              rows="3"
              placeholder="Descrição dos tópicos abordados"
            ></textarea>
            <div *ngIf="isFormInvalido(formCategoria, 'descricao')" class="field-error-text">
              A descrição deve ter no máximo 500 caracteres.
            </div>
          </div>

          <div *ngIf="erroFormCategoria" class="form-alert-error" role="alert">{{ erroFormCategoria }}</div>

          <div class="modal-footer">
            <button type="button" class="btn-ghost-sm" (click)="fecharModal()" [disabled]="salvandoCategoria">Cancelar</button>
            <button type="submit" class="btn-primary" [disabled]="salvandoCategoria">
              {{ salvandoCategoria ? 'Salvando...' : 'Salvar Categoria' }}
            </button>
          </div>
        </form>

        <!-- FORMULÁRIO CONTEÚDOS -->
        <form
          *ngIf="secaoAtiva === 'conteudos'"
          [formGroup]="formConteudo"
          (ngSubmit)="salvarConteudo()"
          class="modal-form"
          novalidate
        >
          <div class="form-group">
            <label class="form-label" for="cnt-titulo">Título do Assunto *</label>
            <input
              id="cnt-titulo"
              type="text"
              formControlName="titulo"
              class="form-input"
              placeholder="Ex: Streams & Lambdas"
            />
            <div *ngIf="isFormInvalido(formConteudo, 'titulo')" class="field-error-text">
              O título é obrigatório.
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label" for="cnt-tecnologia">Tecnologia *</label>
              <select id="cnt-tecnologia" formControlName="tecnologiaId" class="form-input">
                <option *ngIf="tecnologias.length === 0" value="" disabled>
                  Nenhuma tecnologia disponível
                </option>
                <option *ngFor="let tec of tecnologias" [value]="tec.id">
                  {{ tec.nome }}
                </option>
              </select>
              <div *ngIf="tecnologiasCarregando" class="field-error-text">
                Carregando tecnologias da API...
              </div>
              <div *ngIf="tecnologiasErro" class="field-error-text" role="alert">
                {{ tecnologiasErro }}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="cnt-ordem">Ordem de Exibição *</label>
              <input id="cnt-ordem" type="number" formControlName="ordem" class="form-input" />
              <div *ngIf="isFormInvalido(formConteudo, 'ordem')" class="field-error-text">
                Informe a ordem.
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="cnt-texto">Texto Explicativo *</label>
            <textarea
              id="cnt-texto"
              formControlName="texto"
              class="form-textarea"
              rows="4"
              placeholder="Explicação clara e objetiva do conceito"
            ></textarea>
            <div *ngIf="isFormInvalido(formConteudo, 'texto')" class="field-error-text">
              O texto explicativo é obrigatório.
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-ghost-sm" (click)="fecharModal()">Cancelar</button>
            <button
              type="submit"
              class="btn-primary"
              [disabled]="conteudoSalvando || tecnologias.length === 0"
            >
              {{ conteudoSalvando ? 'Salvando...' : 'Salvar Conteúdo' }}
            </button>
          </div>
        </form>

        <!-- FORMULÁRIO EXEMPLOS DE CÓDIGO -->
        <form
          *ngIf="secaoAtiva === 'exemplos'"
          [formGroup]="formExemplo"
          (ngSubmit)="salvarExemplo()"
          class="modal-form"
          novalidate
        >
          <div class="form-group">
            <label class="form-label" for="ex-titulo">Título do Exemplo *</label>
            <input
              id="ex-titulo"
              type="text"
              formControlName="titulo"
              class="form-input"
              placeholder="Ex: Exemplo de Reduce com Soma"
            />
            <div *ngIf="isFormInvalido(formExemplo, 'titulo')" class="field-error-text">
              O título é obrigatório.
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label" for="ex-conteudo">Conteúdo Associado *</label>
              <select id="ex-conteudo" formControlName="conteudoId" class="form-input">
                <option *ngIf="conteudos.length === 0" value="" disabled>
                  Nenhum conteúdo disponível
                </option>
                <option *ngFor="let cnt of conteudos" [value]="cnt.id">
                  {{ obterNomeTecnologia(cnt.tecnologiaId) }} - {{ cnt.titulo }}
                </option>
              </select>
              <div *ngIf="conteudosCarregando" class="field-error-text">
                Carregando conteúdos da API...
              </div>
              <div *ngIf="conteudosErro" class="field-error-text" role="alert">
                {{ conteudosErro }}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="ex-linguagem">Linguagem *</label>
              <input
                id="ex-linguagem"
                type="text"
                formControlName="linguagem"
                class="form-input"
                placeholder="java, python, sql..."
              />
              <div *ngIf="isFormInvalido(formExemplo, 'linguagem')" class="field-error-text">
                A linguagem é obrigatória.
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="ex-codigo">Código *</label>
            <textarea
              id="ex-codigo"
              formControlName="codigo"
              class="form-textarea code-font"
              rows="5"
              placeholder="// insira o bloco de código"
            ></textarea>
            <div *ngIf="isFormInvalido(formExemplo, 'codigo')" class="field-error-text">
              O código é obrigatório.
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="ex-explicacao">Explicação Opcional</label>
            <input
              id="ex-explicacao"
              type="text"
              formControlName="explicacao"
              class="form-input"
              placeholder="Dica ou observação sobre o código"
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="ex-ordem">Ordem de Exibição *</label>
            <input id="ex-ordem" type="number" formControlName="ordem" class="form-input" />
            <div *ngIf="isFormInvalido(formExemplo, 'ordem')" class="field-error-text">
              Informe uma ordem igual ou maior que zero.
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-ghost-sm" (click)="fecharModal()">Cancelar</button>
            <button
              type="submit"
              class="btn-primary"
              [disabled]="exemploSalvando || conteudos.length === 0"
            >
              {{ exemploSalvando ? 'Salvando...' : 'Salvar Exemplo' }}
            </button>
          </div>
        </form>

        <!-- FORMULÁRIO USUÁRIOS -->
        <form
          *ngIf="secaoAtiva === 'usuarios'"
          [formGroup]="formUsuario"
          (ngSubmit)="salvarUsuario()"
          class="modal-form"
          novalidate
        >
          <div class="form-group">
            <label class="form-label" for="usr-nome">Nome Completo *</label>
            <input
              id="usr-nome"
              type="text"
              formControlName="nome"
              class="form-input"
              placeholder="Nome do usuário"
            />
            <div *ngIf="isFormInvalido(formUsuario, 'nome')" class="field-error-text">
              O nome é obrigatório.
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="usr-email">E-mail *</label>
            <input
              id="usr-email"
              type="email"
              formControlName="email"
              class="form-input"
              placeholder="email@exemplo.com"
            />
            <div *ngIf="isFormInvalido(formUsuario, 'email')" class="field-error-text">
              Informe um e-mail válido.
            </div>
          </div>

          <div class="form-group" *ngIf="!editandoId">
            <label class="form-label" for="usr-senha">Senha inicial *</label>
            <input
              id="usr-senha"
              type="password"
              formControlName="senha"
              class="form-input"
              autocomplete="new-password"
            />
            <div *ngIf="isFormInvalido(formUsuario, 'senha')" class="field-error-text">
              A senha deve ter pelo menos 8 caracteres.
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="usr-perfil">Perfil de Acesso *</label>
            <select id="usr-perfil" formControlName="perfil" class="form-input">
              <option value="usuario">Usuário Comum</option>
              <option value="admin">Administrador</option>
            </select>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-ghost-sm" (click)="fecharModal()">Cancelar</button>
            <button type="submit" class="btn-primary">Salvar Usuário</button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL DE CONFIRMAÇÃO DE EXCLUSÃO -->
    <div *ngIf="itemParaExcluir" class="admin-modal-backdrop" (click)="cancelarExclusao()">
      <div #deleteDialog class="admin-modal modal-danger" role="dialog" aria-modal="true" aria-labelledby="confirm-delete-title" tabindex="-1" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3 id="confirm-delete-title" class="modal-title">Confirmar Exclusão</h3>
          <button type="button" class="modal-close" aria-label="Fechar confirmação de exclusão" (click)="cancelarExclusao()">✕</button>
        </div>
        <div class="modal-body-confirm">
          <div class="danger-icon">⚠️</div>
          <p>
            Tem certeza de que deseja excluir <strong>"{{ itemParaExcluir.nome }}"</strong>?
          </p>
          <p class="danger-subtext">Esta ação não pode ser desfeita.</p>
          <p class="danger-subtext">{{ detalhesExclusao }}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-ghost-sm" (click)="cancelarExclusao()">Cancelar</button>
          <button
            type="button"
            class="btn-danger"
            (click)="executarExclusao()"
            [disabled]="exclusaoBloqueada || excluindo"
          >
            {{ excluindo ? 'Excluindo...' : 'Confirmar Exclusão' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class AdminComponent implements AfterViewChecked, OnInit {
  @ViewChild('adminDialog') private adminDialog?: ElementRef<HTMLDivElement>;
  @ViewChild('deleteDialog') private deleteDialog?: ElementRef<HTMLDivElement>;

  secaoAtiva: SecaoAdmin = 'inicio';
  readonly dataAtual = new Date();
  filtroTabela = '';
  mensagemSucesso = '';
  mensagemErro = '';

  tecnologias: Tecnologia[] = [];
  categorias: Categoria[] = [];
  categoriasTecnologia: Categoria[] = [];
  conteudos: Conteudo[] = [];
  exemplos: ExemploCodigo[] = [];
  usuarios: Usuario[] = [];
  tecnologiasCarregando = true;
  tecnologiasErro = '';
  conteudosCarregando = true;
  conteudosErro = '';
  exemplosCarregando = true;
  exemplosErro = '';
  categoriasCarregando = true;
  categoriasTecnologiaErro = '';
  tecnologiaSalvando = false;
  conteudoSalvando = false;
  exemploSalvando = false;

  // Modais
  modalAberto = false;
  editandoId: string | null = null;
  itemParaExcluir: { tipo: TipoItemAdmin; id: string; nome: string } | null = null;
  private focoAntesDoModal: HTMLElement | null = null;
  private focoDoModalPendente = false;
  salvandoCategoria = false;
  erroFormCategoria = '';
  excluindo = false;

  // Formulários Reativos
  formTecnologia: FormGroup;
  formCategoria: FormGroup;
  formConteudo: FormGroup;
  formExemplo: FormGroup;
  formUsuario: FormGroup;

  constructor(
    private dadosService: DadosService,
    public authService: AuthService,
    private tecnologiasService: TecnologiasService,
    private categoriasService: CategoriasService,
    private conteudosService: ConteudosService,
    private exemplosService: ExemplosService,
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {
    this.formTecnologia = this.fb.group({
      nome: ['', [Validators.required, Validators.pattern(/[\s\S]*\S[\s\S]*/)]],
      categoriaId: ['', [Validators.required]],
      descricao: ['', [Validators.required, Validators.pattern(/[\s\S]*\S[\s\S]*/)]],
      resumo: [''],
      versao: [''],
      icone: [''],
      popular: [false],
      recente: [false],
    });

    this.formCategoria = this.fb.group({
      nome: ['', [textoObrigatorioValidator, Validators.maxLength(80)]],
      descricao: ['', [Validators.maxLength(500)]],
    });

    this.formConteudo = this.fb.group({
      titulo: ['', [Validators.required, Validators.pattern(/[\s\S]*\S[\s\S]*/)]],
      tecnologiaId: ['', [Validators.required]],
      texto: ['', [Validators.required, Validators.pattern(/[\s\S]*\S[\s\S]*/)]],
      ordem: [0, [Validators.required, Validators.min(0)]],
    });

    this.formExemplo = this.fb.group({
      titulo: ['', [Validators.required, Validators.pattern(/[\s\S]*\S[\s\S]*/)]],
      conteudoId: ['', [Validators.required]],
      linguagem: ['', [Validators.required, Validators.pattern(/[\s\S]*\S[\s\S]*/)]],
      codigo: ['', [Validators.required, Validators.pattern(/[\s\S]*\S[\s\S]*/)]],
      explicacao: [''],
      ordem: [0, [Validators.required, Validators.min(0)]],
    });

    this.formUsuario = this.fb.group({
      nome: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      perfil: ['usuario', [Validators.required]],
      senha: ['', [Validators.required, Validators.minLength(8)]],
    });
  }

  private async carregarConteudos(): Promise<void> {
    this.conteudosCarregando = true;
    this.conteudosErro = '';
    try {
      this.conteudos = await firstValueFrom(this.conteudosService.listar());
    } catch (error) {
      this.conteudos = [];
      this.conteudosErro = this.mensagemDaFalha(error);
    } finally {
      this.conteudosCarregando = false;
    }
  }

  private async carregarExemplos(): Promise<void> {
    this.exemplosCarregando = true;
    this.exemplosErro = '';
    try {
      this.exemplos = await firstValueFrom(this.exemplosService.listar());
    } catch (error) {
      this.exemplos = [];
      this.exemplosErro = this.mensagemDaFalha(error);
    } finally {
      this.exemplosCarregando = false;
    }
  }

  ngOnInit() {
    this.dadosService.categorias$.subscribe((list) => {
      this.categorias = list;
      this.cdr.markForCheck();
    });
    void this.carregarTecnologias();
    void this.carregarConteudos();
    void this.carregarExemplos();
    void this.carregarCategoriasTecnologia();
    void this.carregarUsuarios();
    this.route.paramMap.subscribe((params) => {
      const secao = params.get('secao');
      const secoes: SecaoAdmin[] = [
        'inicio',
        'usuarios',
        'tecnologias',
        'categorias',
        'conteudos',
        'exemplos',
      ];
      if (!secao) {
        this.secaoAtiva = 'inicio';
      } else if (secoes.includes(secao as SecaoAdmin)) {
        this.secaoAtiva = secao as SecaoAdmin;
      } else {
        this.router.navigate(['/admin/inicio'], { replaceUrl: true });
      }
      this.filtroTabela = '';
    });
  }

  ngAfterViewChecked(): void {
    if (!this.focoDoModalPendente) return;
    this.focoDoModalPendente = false;
    const dialog = this.dialogoAtivo();
    const primeiroCampo = dialog?.querySelector<HTMLElement>(
      'input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
    );
    const primeiroBotao = dialog?.querySelector<HTMLElement>(
      '.modal-footer button:not([disabled]), .modal-close',
    );
    (primeiroCampo ?? primeiroBotao ?? dialog)?.focus();
  }

  @HostListener('document:keydown', ['$event'])
  tratarTecladoDoModal(event: KeyboardEvent): void {
    const dialog = this.dialogoAtivo();
    if (!dialog) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      if (this.modalAberto) this.fecharModal();
      else this.cancelarExclusao();
      return;
    }

    if (event.key !== 'Tab') return;

    const controles = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    );
    const primeiro = controles[0];
    const ultimo = controles[controles.length - 1];

    if (!primeiro || !ultimo) {
      event.preventDefault();
      dialog.focus();
    } else if (!dialog.contains(document.activeElement)) {
      event.preventDefault();
      primeiro.focus();
    } else if (event.shiftKey && document.activeElement === primeiro) {
      event.preventDefault();
      ultimo.focus();
    } else if (!event.shiftKey && document.activeElement === ultimo) {
      event.preventDefault();
      primeiro.focus();
    }
  }

  mudarSecao(secao: SecaoAdmin) {
    this.secaoAtiva = secao;
    this.filtroTabela = '';
    this.mensagemErro = '';
    this.router.navigate(['/admin', secao]);
  }

  async sair(): Promise<void> {
    await this.authService.logout();
    void this.router.navigate(['/']);
  }

  private async carregarTecnologias(): Promise<void> {
    this.tecnologiasCarregando = true;
    this.tecnologiasErro = '';
    try {
      this.tecnologias = await firstValueFrom(this.tecnologiasService.listar());
    } catch (error) {
      this.tecnologias = [];
      this.tecnologiasErro = this.mensagemDaFalha(error);
    } finally {
      this.tecnologiasCarregando = false;
    }
  }

  private async carregarCategoriasTecnologia(): Promise<void> {
    this.categoriasCarregando = true;
    this.categoriasTecnologiaErro = '';
    try {
      await this.categoriasService.carregar();
      const erro = this.categoriasService.erro();
      if (erro) {
        this.categoriasTecnologia = [];
        this.categoriasTecnologiaErro = erro;
      } else {
        this.categoriasTecnologia = this.categoriasService.categorias();
      }
    } catch (error) {
      this.categoriasTecnologia = [];
      this.categoriasTecnologiaErro = this.mensagemDaFalha(error);
    } finally {
      this.categoriasCarregando = false;
    }
  }

  private async carregarUsuarios(): Promise<void> {
    try {
      this.usuarios = await this.authService.getUsuarios();
      this.cdr.markForCheck();
    } catch (error) {
      this.exibirErro(this.mensagemDaFalha(error));
    }
  }

  // Getters para títulos e rótulos
  get tituloSecao(): string {
    switch (this.secaoAtiva) {
      case 'inicio':
        return 'Visão geral';
      case 'tecnologias':
        return 'Gerenciamento de Tecnologias';
      case 'categorias':
        return 'Gerenciamento de Categorias';
      case 'conteudos':
        return 'Gerenciamento de Conteúdos & Assuntos';
      case 'exemplos':
        return 'Gerenciamento de Exemplos de Código';
      case 'usuarios':
        return 'Gerenciamento de Usuários';
    }
  }

  get descricaoSecao(): string {
    switch (this.secaoAtiva) {
      case 'inicio':
        return 'Resumo do conteúdo e das contas do sistema.';
      case 'tecnologias':
        return 'Cadastre, edite e vincule tecnologias às suas respectivas categorias.';
      case 'categorias':
        return 'Categorias temáticas que agrupam as linguagens e ferramentas.';
      case 'conteudos':
        return 'Tópicos detalhados exibidos no sumário da tela de cada tecnologia.';
      case 'exemplos':
        return 'Trechos de sintaxe e código exibidos nos blocos executáveis.';
      case 'usuarios':
        return 'Controle de contas cadastradas e permissões de acesso ao sistema.';
    }
  }

  get rotuloItemSingular(): string {
    switch (this.secaoAtiva) {
      case 'inicio':
        return 'item';
      case 'tecnologias':
        return 'Tecnologia';
      case 'categorias':
        return 'Categoria';
      case 'conteudos':
        return 'Conteúdo';
      case 'exemplos':
        return 'Exemplo';
      case 'usuarios':
        return 'Usuário';
    }
  }

  get rotuloItemPlural(): string {
    switch (this.secaoAtiva) {
      case 'inicio':
        return 'Itens';
      case 'tecnologias':
        return 'Tecnologias';
      case 'categorias':
        return 'Categorias';
      case 'conteudos':
        return 'Conteúdos';
      case 'exemplos':
        return 'Exemplos';
      case 'usuarios':
        return 'Usuários';
    }
  }

  // Filtros
  get tecnologiasFiltradas(): Tecnologia[] {
    const termo = this.filtroTabela.trim().toLowerCase();
    if (!termo) return this.tecnologias;
    return this.tecnologias.filter(
      (t) =>
        t.nome.toLowerCase().includes(termo) ||
        t.descricao.toLowerCase().includes(termo) ||
        (t.categoriaNome && t.categoriaNome.toLowerCase().includes(termo)),
    );
  }

  get estadoTabelaCategorias(): 'carregando' | 'erro' | 'vazio' | 'filtro-vazio' | 'ok' {
    if (this.categorias.length === 0) {
      if (this.categoriasService.carregando()) return 'carregando';
      if (this.categoriasService.erro()) return 'erro';
      return 'vazio';
    }
    return this.categoriasFiltradas.length === 0 ? 'filtro-vazio' : 'ok';
  }

  recarregarCategorias(): void {
    void this.categoriasService.carregar();
  }

  get categoriasFiltradas(): Categoria[] {
    const termo = this.filtroTabela.trim().toLowerCase();
    if (!termo) return this.categorias;
    return this.categorias.filter(
      (c) => c.nome.toLowerCase().includes(termo) || c.descricao.toLowerCase().includes(termo),
    );
  }

  get conteudosFiltrados(): Conteudo[] {
    const termo = this.filtroTabela.trim().toLowerCase();
    if (!termo) return this.conteudos;
    return this.conteudos.filter(
      (c) => c.titulo.toLowerCase().includes(termo) || c.texto.toLowerCase().includes(termo),
    );
  }

  get exemplosFiltrados(): ExemploCodigo[] {
    const termo = this.filtroTabela.trim().toLowerCase();
    if (!termo) return this.exemplos;
    return this.exemplos.filter(
      (e) =>
        e.titulo.toLowerCase().includes(termo) ||
        e.linguagem.toLowerCase().includes(termo) ||
        e.codigo.toLowerCase().includes(termo),
    );
  }

  get usuariosFiltrados(): Usuario[] {
    const termo = this.filtroTabela.trim().toLowerCase();
    if (!termo) return this.usuarios;
    return this.usuarios.filter(
      (u) => u.nome.toLowerCase().includes(termo) || u.email.toLowerCase().includes(termo),
    );
  }

  get totalItensFiltrados(): number {
    switch (this.secaoAtiva) {
      case 'inicio':
        return 0;
      case 'tecnologias':
        return this.tecnologiasFiltradas.length;
      case 'categorias':
        return this.categoriasFiltradas.length;
      case 'conteudos':
        return this.conteudosFiltrados.length;
      case 'exemplos':
        return this.exemplosFiltrados.length;
      case 'usuarios':
        return this.usuariosFiltrados.length;
    }
  }

  get totalAdministradores(): number {
    return this.usuarios.filter((usuario) => usuario.perfil === 'admin').length;
  }

  obterNomeTecnologia(tecnologiaId: string): string {
    const t = this.tecnologias.find((item) => item.id === tecnologiaId);
    return t ? t.nome : 'N/A';
  }

  obterTituloConteudo(conteudoId: string): string {
    const c = this.conteudos.find((item) => item.id === conteudoId);
    return c ? c.titulo : 'N/A';
  }

  isFormInvalido(form: FormGroup, campo: string): boolean {
    const control = form.get(campo);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  // Modais de Edição / Criação
  abrirModalCriacao() {
    this.prepararAberturaDoModal();
    this.editandoId = null;
    this.modalAberto = true;

    if (this.secaoAtiva === 'tecnologias') {
      this.formTecnologia.reset({
        nome: '',
        categoriaId: this.categoriasTecnologia[0]?.id || '',
        descricao: '',
        resumo: '',
        versao: '',
        icone: '',
        popular: false,
        recente: true,
      });
    } else if (this.secaoAtiva === 'categorias') {
      this.erroFormCategoria = '';
      this.formCategoria.reset({ nome: '', descricao: '' });
    } else if (this.secaoAtiva === 'conteudos') {
      this.formConteudo.reset({
        titulo: '',
        tecnologiaId: this.tecnologias[0]?.id || '',
        texto: '',
        ordem: this.conteudos.length,
      });
    } else if (this.secaoAtiva === 'exemplos') {
      this.formExemplo.reset({
        titulo: '',
        conteudoId: this.conteudos[0]?.id || '',
        linguagem: 'java',
        codigo: '',
        explicacao: '',
        ordem: this.exemplos.length,
      });
    } else if (this.secaoAtiva === 'usuarios') {
      this.formUsuario.get('senha')?.setValidators([Validators.required, Validators.minLength(8)]);
      this.formUsuario.get('senha')?.updateValueAndValidity();
      this.formUsuario.reset({
        nome: '',
        email: '',
        perfil: 'usuario',
        senha: '',
      });
    }
  }

  abrirModalEdicaoTecnologia(tec: Tecnologia) {
    this.prepararAberturaDoModal();
    this.editandoId = tec.id;
    this.modalAberto = true;
    this.formTecnologia.patchValue({
      nome: tec.nome,
      categoriaId: tec.categoriaId,
      descricao: tec.descricao,
      resumo: tec.resumo || '',
      versao: tec.versao || '',
      icone: tec.icone || '',
      popular: tec.popular,
      recente: tec.recente,
    });
  }

  abrirModalEdicaoCategoria(cat: Categoria) {
    this.prepararAberturaDoModal();
    this.editandoId = cat.id;
    this.modalAberto = true;
    this.erroFormCategoria = '';
    this.formCategoria.patchValue({
      nome: cat.nome,
      descricao: cat.descricao,
    });
  }

  abrirModalEdicaoConteudo(cnt: Conteudo) {
    this.prepararAberturaDoModal();
    this.editandoId = cnt.id;
    this.modalAberto = true;
    this.formConteudo.patchValue({
      titulo: cnt.titulo,
      tecnologiaId: cnt.tecnologiaId,
      texto: cnt.texto,
      ordem: cnt.ordem,
    });
  }

  abrirModalEdicaoExemplo(ex: ExemploCodigo) {
    this.prepararAberturaDoModal();
    this.editandoId = ex.id;
    this.modalAberto = true;
    this.formExemplo.patchValue({
      titulo: ex.titulo,
      conteudoId: ex.conteudoId,
      linguagem: ex.linguagem,
      codigo: ex.codigo,
      explicacao: ex.explicacao || '',
      ordem: ex.ordem ?? 0,
    });
  }

  abrirModalEdicaoUsuario(usr: Usuario) {
    this.prepararAberturaDoModal();
    this.editandoId = usr.id;
    this.modalAberto = true;
    this.formUsuario.get('senha')?.clearValidators();
    this.formUsuario.get('senha')?.updateValueAndValidity();
    this.formUsuario.patchValue({
      nome: usr.nome,
      email: usr.email,
      perfil: usr.perfil,
      senha: '',
    });
  }

  fecharModal() {
    this.modalAberto = false;
    this.editandoId = null;
    this.erroFormCategoria = '';
    this.restaurarFoco();
    this.cdr.markForCheck();
  }

  exibirSucesso(msg: string) {
    this.mensagemErro = '';
    this.mensagemSucesso = msg;
    this.cdr.markForCheck();
    setTimeout(() => {
      this.mensagemSucesso = '';
      this.cdr.markForCheck();
    }, 3500);
  }

  exibirErro(msg: string) {
    this.mensagemSucesso = '';
    this.mensagemErro = msg;
    this.cdr.markForCheck();
  }

  private mensagemDaFalha(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const mensagem = error.error?.message;
      if (Array.isArray(mensagem)) return mensagem.join(' ');
      if (typeof mensagem === 'string') return mensagem;
      return 'Não foi possível concluir a ação. Tente novamente.';
    }
    return error instanceof Error
      ? error.message
      : 'Não foi possível concluir a ação. Tente novamente.';
  }

  get detalhesExclusao(): string {
    if (!this.itemParaExcluir) return '';
    const { tipo, id } = this.itemParaExcluir;
    if (tipo === 'categoria') {
      const quantidade = this.tecnologiasDaCategoria(id).length;
      return quantidade
        ? `Esta categoria possui ${quantidade} tecnologia(s) e não pode ser excluída enquanto houver vínculos.`
        : 'A categoria não possui tecnologias associadas.';
    }
    if (tipo === 'tecnologia') {
      return 'A tecnologia, todos os seus conteúdos e exemplos de código associados serão apagados permanentemente.';
    }
    if (tipo === 'conteudo') {
      const quantidade = this.exemplos.filter((exemplo) => exemplo.conteudoId === id).length;
      return `Também serão excluídos ${quantidade} exemplo(s) de código associado(s).`;
    }
    return '';
  }

  get exclusaoBloqueada(): boolean {
    return (
      this.itemParaExcluir?.tipo === 'categoria' &&
      this.tecnologiasDaCategoria(this.itemParaExcluir.id).length > 0
    );
  }

  /** O servidor também valida vínculos; este bloqueio evita uma requisição desnecessária. */
  private tecnologiasDaCategoria(categoriaId: string): Tecnologia[] {
    const categoria = this.categorias.find(item => item.id === categoriaId);
    return categoria
      ? this.tecnologias.filter(tecnologia => this.dadosService.tecnologiaPertenceACategoria(tecnologia, categoria))
      : [];
  }

  // Ações de Salvar
  async salvarTecnologia(): Promise<void> {
    if (this.formTecnologia.invalid) {
      this.formTecnologia.markAllAsTouched();
      return;
    }
    if (!this.categoriasTecnologia.length || this.tecnologiaSalvando) return;

    const val = this.formTecnologia.getRawValue();
    const dados: DadosTecnologia = {
      nome: val.nome.trim(),
      categoriaId: val.categoriaId,
      descricao: val.descricao.trim(),
      resumo: val.resumo.trim(),
      versao: val.versao.trim(),
      icone: val.icone.trim(),
      popular: val.popular,
      recente: val.recente,
    };
    const id = this.editandoId;
    this.tecnologiaSalvando = true;
    try {
      if (id) {
        await firstValueFrom(
          this.tecnologiasService.atualizar(id, dados, this.authService.cabecalhosAutenticacao),
        );
      } else {
        await firstValueFrom(
          this.tecnologiasService.criar(dados, this.authService.cabecalhosAutenticacao),
        );
      }
      await this.carregarTecnologias();
      this.exibirSucesso(
        id
          ? `Tecnologia "${dados.nome}" atualizada com sucesso!`
          : `Tecnologia "${dados.nome}" adicionada com sucesso!`,
      );
      this.fecharModal();
    } catch (error) {
      this.exibirErro(this.mensagemDaFalha(error));
    } finally {
      this.tecnologiaSalvando = false;
    }
  }

  async salvarCategoria(): Promise<void> {
    if (this.salvandoCategoria) return;
    if (this.formCategoria.invalid) {
      this.formCategoria.markAllAsTouched();
      return;
    }
    const { nome, descricao } = this.formCategoria.value as { nome: string; descricao: string | null };
    const dados = { nome: nome.trim(), descricao: (descricao ?? '').trim() };
    const editandoId = this.editandoId;

    this.salvandoCategoria = true;
    this.erroFormCategoria = '';
    try {
      if (editandoId) {
        await this.categoriasService.atualizar(editandoId, dados);
      } else {
        await this.categoriasService.criar(dados);
      }
      this.exibirSucesso(
        editandoId
          ? `Categoria "${dados.nome}" atualizada com sucesso!`
          : `Categoria "${dados.nome}" adicionada com sucesso!`,
      );
      this.fecharModal();
    } catch (error) {
      // Mantém o modal aberto para o administrador corrigir (ex.: nome duplicado).
      this.erroFormCategoria = this.mensagemDaFalha(error);
    } finally {
      this.salvandoCategoria = false;
      this.cdr.markForCheck();
    }
  }

  async salvarConteudo(): Promise<void> {
    if (this.formConteudo.invalid) {
      this.formConteudo.markAllAsTouched();
      return;
    }
    if (this.conteudoSalvando) return;
    const val = this.formConteudo.getRawValue();
    const dados: DadosConteudo = {
      titulo: val.titulo.trim(),
      tecnologiaId: val.tecnologiaId,
      texto: val.texto.trim(),
      ordem: Number(val.ordem),
    };
    const id = this.editandoId;
    this.conteudoSalvando = true;
    try {
      if (id) {
        await firstValueFrom(
          this.conteudosService.atualizar(
            id,
            dados,
            this.authService.cabecalhosAutenticacao,
          ),
        );
      } else {
        await firstValueFrom(
          this.conteudosService.criar(dados, this.authService.cabecalhosAutenticacao),
        );
      }
      await this.carregarConteudos();
      this.exibirSucesso(
        id
          ? `Conteúdo "${dados.titulo}" atualizado com sucesso!`
          : `Conteúdo "${dados.titulo}" adicionado com sucesso!`,
      );
      this.fecharModal();
    } catch (error) {
      this.exibirErro(this.mensagemDaFalha(error));
    } finally {
      this.conteudoSalvando = false;
    }
  }

  async salvarExemplo(): Promise<void> {
    if (this.formExemplo.invalid) {
      this.formExemplo.markAllAsTouched();
      return;
    }
    if (this.exemploSalvando) return;
    const val = this.formExemplo.getRawValue();
    const dados: DadosExemploCodigo = {
      titulo: val.titulo.trim(),
      conteudoId: val.conteudoId,
      linguagem: val.linguagem.trim(),
      codigo: val.codigo,
      explicacao: val.explicacao.trim() || undefined,
      ordem: Number(val.ordem),
    };
    const id = this.editandoId;
    this.exemploSalvando = true;
    try {
      if (id) {
        await firstValueFrom(
          this.exemplosService.atualizar(
            id,
            dados,
            this.authService.cabecalhosAutenticacao,
          ),
        );
      } else {
        await firstValueFrom(
          this.exemplosService.criar(dados, this.authService.cabecalhosAutenticacao),
        );
      }
      await this.carregarExemplos();
      this.exibirSucesso(
        id
          ? `Exemplo "${dados.titulo}" atualizado com sucesso!`
          : `Exemplo "${dados.titulo}" adicionado com sucesso!`,
      );
      this.fecharModal();
    } catch (error) {
      this.exibirErro(this.mensagemDaFalha(error));
    } finally {
      this.exemploSalvando = false;
    }
  }

  async salvarUsuario() {
    if (this.formUsuario.invalid) {
      this.formUsuario.markAllAsTouched();
      return;
    }
    const val = this.formUsuario.value;
    const atual = this.usuarios.find((usuario) => usuario.id === this.editandoId);
    const outrosAdmins = this.usuarios.filter(
      (usuario) => usuario.perfil === 'admin' && usuario.id !== atual?.id,
    );
    if (
      atual?.id === this.authService.usuarioAtual()?.id &&
      val.perfil !== 'admin' &&
      outrosAdmins.length === 0
    ) {
      this.exibirErro('Não é possível remover o perfil do único administrador cadastrado.');
      return;
    }
    try {
      const { senha, ...dadosUsuario } = val;
      await this.authService.salvarUsuario({
        id: this.editandoId || undefined,
        ...dadosUsuario,
        senha,
      });
      await this.carregarUsuarios();
      this.exibirSucesso(
        this.editandoId
          ? `Usuário "${val.nome}" atualizado com sucesso!`
          : `Usuário "${val.nome}" cadastrado com sucesso!`,
      );
      this.fecharModal();
    } catch (error) {
      this.exibirErro(this.mensagemDaFalha(error));
    }
  }

  // Exclusão
  confirmarExclusao(tipo: TipoItemAdmin, id: string, nome: string) {
    this.mensagemErro = '';
    if (tipo === 'usuario' && id === this.authService.usuarioAtual()?.id) {
      this.exibirErro('Não é possível excluir o usuário que está conectado.');
      return;
    }
    if (tipo === 'usuario') {
      const usuario = this.usuarios.find((item) => item.id === id);
      const adminsRestantes = this.usuarios.filter(
        (item) => item.perfil === 'admin' && item.id !== id,
      );
      if (usuario?.perfil === 'admin' && adminsRestantes.length === 0) {
        this.exibirErro('Não é possível excluir o único administrador cadastrado.');
        return;
      }
    }
    this.prepararAberturaDoModal();
    this.itemParaExcluir = { tipo, id, nome };
  }

  cancelarExclusao(focarTabela = false) {
    this.itemParaExcluir = null;
    this.cdr.markForCheck();
    if (focarTabela) {
      this.focoAntesDoModal = null;
      document.querySelector<HTMLElement>('.admin-table-card')?.focus();
      return;
    }
    this.restaurarFoco();
  }

  async executarExclusao(): Promise<void> {
    if (!this.itemParaExcluir || this.excluindo) return;
    const { tipo, id, nome } = this.itemParaExcluir;

    this.excluindo = true;
    try {
      if (tipo === 'tecnologia') {
        await firstValueFrom(
          this.tecnologiasService.excluir(id, this.authService.cabecalhosAutenticacao),
        );
        await this.carregarTecnologias();
        await this.carregarConteudos();
        await this.carregarExemplos();
      } else if (tipo === 'categoria') {
        await this.categoriasService.excluir(id);
      } else if (tipo === 'conteudo') {
        await firstValueFrom(
          this.conteudosService.excluir(id, this.authService.cabecalhosAutenticacao),
        );
        await this.carregarConteudos();
        await this.carregarExemplos();
      } else if (tipo === 'exemplo') {
        await firstValueFrom(
          this.exemplosService.excluir(id, this.authService.cabecalhosAutenticacao),
        );
        await this.carregarExemplos();
      } else {
        await this.authService.excluirUsuario(id);
        await this.carregarUsuarios();
      }

      this.exibirSucesso(`"${nome}" foi excluído com sucesso!`);
      this.cancelarExclusao(true);
    } catch (error) {
      // Ex.: 409 quando a categoria ainda tem tecnologias vinculadas no servidor.
      this.exibirErro(this.mensagemDaFalha(error));
      this.cancelarExclusao();
    } finally {
      this.excluindo = false;
      this.cdr.markForCheck();
    }
  }

  private prepararAberturaDoModal(): void {
    this.focoAntesDoModal = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    this.focoDoModalPendente = true;
  }

  private restaurarFoco(): void {
    const elemento = this.focoAntesDoModal;
    this.focoAntesDoModal = null;
    if (elemento?.isConnected) {
      elemento.focus();
    } else {
      document.querySelector<HTMLElement>('.admin-table-card')?.focus();
    }
  }

  private dialogoAtivo(): HTMLDivElement | null {
    return this.modalAberto
      ? this.adminDialog?.nativeElement ?? null
      : this.itemParaExcluir
        ? this.deleteDialog?.nativeElement ?? null
        : null;
  }
}
export default AdminComponent;
