import 'server-only';
import { cookies } from 'next/headers';
import { env } from '@/env';
import { ROUTES } from '@/constants/routes';
import { CONTEXT_COOKIE, MFA_COOKIE, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from '@/lib/auth/cookies';
import type { LoginSuccess } from './types';

/** Destino seguro após o login (apenas caminhos internos; a Plataforma vai sempre para a sua área). */
function landingFor(role: string, next: string): string {
  if (next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/login') && role !== 'PLATFORM_ADMIN') return next;
  return role === 'PLATFORM_ADMIN' ? ROUTES.platform.organizations : ROUTES.dashboard;
}

/** Acrescenta o aviso "sessão anterior terminada" (UC-A03 2.2) ao destino. */
function withNotice(path: string, previousSessionEnded: boolean): string {
  if (!previousSessionEnded) return path;
  return `${path}${path.includes('?') ? '&' : '?'}aviso=sessao-anterior`;
}

/** Guarda o JWT no cookie HttpOnly e devolve o destino. Usado pelo login e pelo passo 2FA. */
export async function storeSession(result: LoginSuccess, next: string): Promise<string> {
  const store = await cookies();
  store.set(SESSION_COOKIE, result.accessToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  store.delete(CONTEXT_COOKIE);
  store.delete(MFA_COOKIE);
  return withNotice(landingFor(result.role, next), result.previousSessionEnded);
}
