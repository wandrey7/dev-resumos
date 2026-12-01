import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-recuperar-senha',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page-container">
      <div class="auth-card">
        <div class="auth-header">
          <a routerLink="/" class="auth-logo">
            <span class="logo-badge">DR</span>
            <span class="logo-text">Dev<span class="logo-highlight">Resumos</span></span>
          </a>
          <h1 class="auth-title">Recuperação de senha</h1>
          <p class="auth-subtitle">Informe o e-mail cadastrado</p>
        </div>

        <div *ngIf="erroMensagem()" class="form-alert-error" role="alert">
          <span>{{ erroMensagem() }}</span>
        </div>

        <div *ngIf="solicitado()" class="form-alert-success" role="status">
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
          <span>Se o e-mail existir, enviaremos as instruções para redefinição de senha.</span>
        </div>

        <form
          *ngIf="!solicitado()"
          [formGroup]="recuperarForm"
          (ngSubmit)="solicitar()"
          class="auth-form"
          novalidate
        >
          <div class="form-group">
            <label for="email" class="form-label">E-mail cadastrado</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              class="form-input"
              [class.input-error]="campoInvalido()"
              placeholder="seu.email@exemplo.com"
              autocomplete="email"
            />
            <div *ngIf="campoInvalido()" class="field-error-text">
              <span *ngIf="recuperarForm.get('email')?.hasError('required')"
                >O e-mail é obrigatório.</span
              >
              <span *ngIf="recuperarForm.get('email')?.hasError('email')"
                >Informe um e-mail válido.</span
              >
            </div>
          </div>

          <button type="submit" class="btn-primary-block" [disabled]="submetendo()">
            <span>{{ submetendo() ? 'Enviando...' : 'Enviar instruções' }}</span>
          </button>
        </form>

        <div class="auth-footer-prompt">
          <a routerLink="/login" class="auth-switch-link">← Voltar para o login</a>
        </div>
      </div>
    </div>
  `,
})
export class RecuperarSenhaComponent {
  readonly recuperarForm: FormGroup;
  readonly solicitado = signal(false);
  readonly submetendo = signal(false);
  readonly erroMensagem = signal('');

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
  ) {
    this.recuperarForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  campoInvalido(): boolean {
    const control = this.recuperarForm.get('email');
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  async solicitar(): Promise<void> {
    if (this.recuperarForm.invalid) {
      this.recuperarForm.markAllAsTouched();
      return;
    }

    this.erroMensagem.set('');
    this.submetendo.set(true);
    try {
      await this.auth.recuperarSenha(this.recuperarForm.value.email);
      this.solicitado.set(true);
    } catch {
      this.erroMensagem.set('Não foi possível solicitar a recuperação. Tente novamente.');
    } finally {
      this.submetendo.set(false);
    }
  }
}
