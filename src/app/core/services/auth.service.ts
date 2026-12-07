import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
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

const CHAVE_TOKEN = 'devresumos_token';
const MENSAGEM_GENERICA = 'Não foi possível concluir a ação. Tente novamente.';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _usuario = signal<Usuario | null>(null);
  readonly usuarioAtual = this._usuario.asReadonly();
  /** Resolve depois de validar o token salvo contra o servidor. */
  readonly pronto: Promise<void>;

  constructor(private readonly http: HttpClient) {
    this.pronto = this.lerToken() ? this.carregarPerfil() : Promise.resolve();
  }

  get ehAdmin(): boolean {
    return this._usuario()?.perfil === 'admin';
  }

  get estaAutenticado(): boolean {
    return this._usuario() !== null;
  }

  get cabecalhosAutenticacao(): HttpHeaders {
    return this.headers();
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
      this.gravarToken(resposta.access_token);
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
      await firstValueFrom(
        this.http.post(`${API_URL}/auth/logout`, {}, { headers: this.headers() }),
      );
    } catch {
      // token já expirado/inválido: encerra a sessão local mesmo assim
    }
    this._usuario.set(null);
    this.removerToken();
  }

  async recuperarSenha(email: string): Promise<void> {
    await firstValueFrom(this.http.post(`${API_URL}/auth/recuperar-senha`, { email }));
  }

  async getUsuarios(): Promise<Usuario[]> {
    try {
      return await firstValueFrom(
        this.http.get<Usuario[]>(`${API_URL}/usuarios`, { headers: this.headers() }),
      );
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
        ? this.http.patch<Usuario>(`${API_URL}/usuarios/${dados.id}`, corpo, {
            headers: this.headers(),
          })
        : this.http.post<Usuario>(`${API_URL}/usuarios`, corpo, {
            headers: this.headers(),
          });
      const usuario = await firstValueFrom(requisicao);
      if (this._usuario()?.id === usuario.id) this._usuario.set(usuario);
      return usuario;
    } catch (error) {
      throw new Error(this.extrairErro(error).erro);
    }
  }

  async excluirUsuario(id: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${API_URL}/usuarios/${id}`, { headers: this.headers() }),
      );
    } catch (error) {
      throw new Error(this.extrairErro(error).erro);
    }
  }

  /** Cabeçalhos com o token da sessão, para serviços que chamam rotas protegidas. */
  cabecalhosAutenticados(): HttpHeaders {
    return this.headers();
  }

  private async carregarPerfil(): Promise<void> {
    try {
      const usuario = await firstValueFrom(
        this.http.get<Usuario>(`${API_URL}/auth/me`, { headers: this.headers() }),
      );
      this._usuario.set(usuario);
    } catch {
      this._usuario.set(null);
      this.removerToken();
    }
  }

  private headers(): HttpHeaders {
    const token = this.lerToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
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

  private lerToken(): string | null {
    try {
      return localStorage.getItem(CHAVE_TOKEN);
    } catch {
      return null;
    }
  }

  private gravarToken(token: string): void {
    try {
      localStorage.setItem(CHAVE_TOKEN, token);
    } catch {
      // storage indisponível: sessão fica só em memória
    }
  }

  private removerToken(): void {
    try {
      localStorage.removeItem(CHAVE_TOKEN);
    } catch {
      // ignora
    }
  }
}
