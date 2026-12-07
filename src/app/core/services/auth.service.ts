import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Usuario } from '../models/models';
import { API_URL } from './api-url';

export { API_URL } from './api-url';

export interface ResultadoCadastro {
  ok: boolean;
  erro?: string;
  campo?: 'nome' | 'email' | 'senha';
}

interface RespostaLogin {
  access_token: string;
  usuario: Usuario;
}

export type ResultadoLogin = { ok: true } | { ok: false; erro: string };

/**
 * Marcador local de "existe sessão". Não é credencial: o token fica no cookie
 * httpOnly `devresumos_sessao`, que o JavaScript não consegue ler.
 */
const CHAVE_SESSAO = 'devresumos_sessao';
/** Chave antiga, onde o token ficava exposto ao JavaScript. Removida ao iniciar. */
const CHAVE_TOKEN_ANTIGA = 'devresumos_token';
const MENSAGEM_GENERICA = 'Não foi possível concluir a ação. Tente novamente.';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _usuario = signal<Usuario | null>(null);
  readonly usuarioAtual = this._usuario.asReadonly();
  /** Resolve depois de validar a sessão (cookie) contra o servidor. */
  readonly pronto: Promise<void>;

  constructor(private readonly http: HttpClient) {
    this.removerTokenAntigo();
    this.pronto = this.temSessao() ? this.carregarPerfil() : Promise.resolve();
  }

  get ehAdmin(): boolean {
    return this._usuario()?.perfil === 'admin';
  }

  get estaAutenticado(): boolean {
    return this._usuario() !== null;
  }

  async cadastrar(nome: string, email: string, senha: string): Promise<ResultadoCadastro> {
    try {
      await firstValueFrom(this.http.post(`${API_URL}/auth/cadastro`, { nome, email, senha }));
      return { ok: true };
    } catch (error) {
      const { erro, campo } = this.extrairErro(error);
      return { ok: false, erro, campo };
    }
  }

  async login(email: string, senha: string): Promise<ResultadoLogin> {
    try {
      const resposta = await firstValueFrom(
        this.http.post<RespostaLogin>(`${API_URL}/auth/login`, { email, senha }),
      );
      // O token vem no corpo para clientes de API, mas aqui só o cookie importa.
      this.marcarSessao();
      this._usuario.set(resposta.usuario);
      return { ok: true };
    } catch (error) {
      if (!(error instanceof HttpErrorResponse)) throw error;

      if (error.status === 401) {
        return { ok: false, erro: 'E-mail ou senha inválidos.' };
      }

      if (error.status === 0 || error.status >= 500) {
        return {
          ok: false,
          erro: 'Serviço temporariamente indisponível. Tente novamente em instantes.',
        };
      }

      return {
        ok: false,
        erro: 'Não foi possível entrar. Verifique os dados e tente novamente.',
      };
    }
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${API_URL}/auth/logout`, {}));
    } catch {
      // token já expirado/inválido: encerra a sessão local mesmo assim
    }
    this._usuario.set(null);
    this.limparSessao();
  }

  async recuperarSenha(email: string): Promise<void> {
    await firstValueFrom(this.http.post(`${API_URL}/auth/recuperar-senha`, { email }));
  }

  async getUsuarios(): Promise<Usuario[]> {
    try {
      return await firstValueFrom(this.http.get<Usuario[]>(`${API_URL}/usuarios`));
    } catch (error) {
      throw new Error(this.extrairErro(error).erro);
    }
  }

  async salvarUsuario(dados: Partial<Usuario> & { senha?: string }): Promise<Usuario> {
    const corpo: Record<string, unknown> = {
      nome: dados.nome,
      email: dados.email,
      perfil: dados.perfil,
    };
    if (dados.senha) corpo['senha'] = dados.senha;

    try {
      const requisicao = dados.id
        ? this.http.patch<Usuario>(`${API_URL}/usuarios/${dados.id}`, corpo)
        : this.http.post<Usuario>(`${API_URL}/usuarios`, corpo);
      const usuario = await firstValueFrom(requisicao);
      if (this._usuario()?.id === usuario.id) this._usuario.set(usuario);
      return usuario;
    } catch (error) {
      throw new Error(this.extrairErro(error).erro);
    }
  }

  async excluirUsuario(id: string): Promise<void> {
    try {
      await firstValueFrom(this.http.delete(`${API_URL}/usuarios/${id}`));
    } catch (error) {
      throw new Error(this.extrairErro(error).erro);
    }
  }

  private async carregarPerfil(): Promise<void> {
    try {
      const usuario = await firstValueFrom(this.http.get<Usuario>(`${API_URL}/auth/me`));
      this._usuario.set(usuario);
    } catch {
      this._usuario.set(null);
      this.limparSessao();
    }
  }

  private extrairErro(error: unknown): {
    erro: string;
    campo?: 'nome' | 'email' | 'senha';
  } {
    const corpo = (error as { error?: { message?: string | string[]; campo?: string } })?.error;
    const mensagem = corpo?.message;
    return {
      erro: Array.isArray(mensagem) ? mensagem.join(' ') : (mensagem ?? MENSAGEM_GENERICA),
      campo: corpo?.campo as 'nome' | 'email' | 'senha' | undefined,
    };
  }

  private temSessao(): boolean {
    try {
      return localStorage.getItem(CHAVE_SESSAO) !== null;
    } catch {
      return false;
    }
  }

  private marcarSessao(): void {
    try {
      localStorage.setItem(CHAVE_SESSAO, '1');
    } catch {
      // storage indisponível: a sessão continua valendo pelo cookie
    }
  }

  private limparSessao(): void {
    try {
      localStorage.removeItem(CHAVE_SESSAO);
    } catch {
      // ignora
    }
  }

  private removerTokenAntigo(): void {
    try {
      localStorage.removeItem(CHAVE_TOKEN_ANTIGA);
    } catch {
      // ignora
    }
  }
}
