'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { env } from '@/env';
import { upstreamHeaders } from '@/lib/api/upstream-headers';
import { CONTEXT_COOKIE, SESSION_COOKIE } from '@/lib/auth/cookies';
import { ROUTES } from '@/constants/routes';

/** Termina a sessão no servidor (UC-A03 6.1); falhas de rede não impedem a limpeza local. */
async function endServerSession(reason: 'LOGOUT' | 'IDLE_TIMEOUT'): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await fetch(`${env.API_URL}/auth/logout`, {
        method: 'POST',
        headers: await upstreamHeaders({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }),
        body: JSON.stringify({ reason }),
        cache: 'no-store',
      });
    } catch {
      // A sessão expira de qualquer forma no servidor.
    }
  }
  store.delete(SESSION_COOKIE);
  store.delete(CONTEXT_COOKIE);
}

/** "Terminar sessão" (logout manual). */
export async function logout(): Promise<void> {
  await endServerSession('LOGOUT');
  redirect(ROUTES.login);
}

/** Logout automático por inatividade (fim da contagem do aviso — UC-A03 passo 5). */
export async function logoutForInactivity(): Promise<void> {
  await endServerSession('IDLE_TIMEOUT');
  redirect(`${ROUTES.login}?motivo=inatividade`);
}
