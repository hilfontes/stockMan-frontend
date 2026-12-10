import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { CONTEXT_COOKIE, MFA_COOKIE, SESSION_COOKIE } from '@/lib/auth/cookies';
import { SESSION_END_MOTIVES } from '@/features/auth/session-messages';

/**
 * Sessão inválida/expirada: limpa os cookies e volta ao login com o motivo (UC-A03), quando a
 * API o indicou: inatividade, sessão iniciada noutro dispositivo, logout forçado pelo Admin…
 */
export async function GET(request: NextRequest) {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(CONTEXT_COOKIE);
  store.delete(MFA_COOKIE);
  const reason = request.nextUrl.searchParams.get('motivo') ?? '';
  const motive = SESSION_END_MOTIVES[reason];
  return NextResponse.redirect(new URL(motive ? `/login?motivo=${motive}` : '/login?expirada=1', request.url));
}
