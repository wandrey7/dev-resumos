import type { CookieOptions } from 'express';

/** Nome do cookie que guarda o JWT da sessão (httpOnly, fora do alcance do JavaScript). */
export const NOME_COOKIE_SESSAO = 'devresumos_sessao';

/** Lê um cookie do cabeçalho `Cookie` sem depender de middleware extra. */
export function lerCookie(
  cabecalho: string | undefined,
  nome: string,
): string | undefined {
  if (!cabecalho) return undefined;
  for (const parte of cabecalho.split(';')) {
    const separador = parte.indexOf('=');
    if (separador === -1) continue;
    if (parte.slice(0, separador).trim() === nome) {
      return decodeURIComponent(parte.slice(separador + 1).trim());
    }
  }
  return undefined;
}

export function opcoesCookie(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

const UNIDADES: Record<string, number> = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

/** Converte JWT_EXPIRES_IN (ex.: `8h`) para milissegundos; cai no padrão de 8h. */
export function duracaoEmMs(valor: string | undefined): number {
  const achado = /^(\d+)([smhd])$/.exec(valor?.trim() ?? '');
  if (!achado) return 8 * UNIDADES['h'];
  return Number(achado[1]) * UNIDADES[achado[2]];
}
