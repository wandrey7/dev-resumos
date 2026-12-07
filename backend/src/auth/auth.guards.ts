import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Perfil, Usuario } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NOME_COOKIE_SESSAO, lerCookie } from './cookie';

export type UsuarioPublico = Omit<Usuario, 'senhaHash' | 'tokenVersion'>;

export function usuarioPublico(usuario: Usuario): UsuarioPublico {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
    criadoEm: usuario.criadoEm,
  };
}

interface Requisicao {
  headers: Record<string, string | undefined>;
  usuario?: UsuarioPublico;
}

interface TokenPayload {
  sub: string;
  /** Versão do token; ausente em tokens emitidos antes do controle de logout. */
  ver?: number;
}

export const PERFIS_KEY = 'perfis';
export const Perfis = (...perfis: Perfil[]) => SetMetadata(PERFIS_KEY, perfis);

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Requisicao>();
    const cabecalho = req.headers.authorization;
    const token = cabecalho?.startsWith('Bearer ')
      ? cabecalho.slice(7)
      : lerCookie(req.headers.cookie, NOME_COOKIE_SESSAO);

    if (!token) {
      throw new UnauthorizedException('Token de acesso ausente.');
    }

    let payload: TokenPayload;
    try {
      payload = await this.jwt.verifyAsync<TokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Token inválido ou expirado.');
    }

    const usuario = await this.prisma.usuario.findUnique({
      where: { id: payload.sub },
    });
    if (!usuario) {
      throw new UnauthorizedException('Sessão expirada. Faça login novamente.');
    }
    if ((payload.ver ?? 0) !== (usuario.tokenVersion ?? 0)) {
      throw new UnauthorizedException(
        'Sessão encerrada. Faça login novamente.',
      );
    }

    req.usuario = usuarioPublico(usuario);
    return true;
  }
}

@Injectable()
export class PerfisGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const exigidos = this.reflector.getAllAndOverride<Perfil[] | undefined>(
      PERFIS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!exigidos?.length) return true;

    const req = context.switchToHttp().getRequest<Requisicao>();
    if (!req.usuario || !exigidos.includes(req.usuario.perfil)) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este recurso.',
      );
    }
    return true;
  }
}
