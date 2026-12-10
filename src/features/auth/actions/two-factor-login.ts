'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { type ActionState, toActionError } from '@/lib/action-state';
import { apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { MFA_COOKIE } from '@/lib/auth/cookies';
import { twoFactorCodeSchema } from '../schemas/auth.schema';
import { storeSession } from '../session-cookie';
import type { LoginSuccess } from '../types';

async function challenge(): Promise<string> {
  const token = (await cookies()).get(MFA_COOKIE)?.value;
  if (!token) redirect('/login?motivo=verificacao-expirada');
  return token;
}

/** Desafio expirado ou inválido → recomeçar no login. */
function restartIfExpired(error: unknown): void {
  if (isApiError(error) && error.code === 'MFA_CHALLENGE_INVALID') redirect('/login?motivo=verificacao-expirada');
}

/** UC-A01 passos 5–8 — código da aplicação autenticadora ou código de recuperação. */
export async function verifyTwoFactorLogin(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = twoFactorCodeSchema.safeParse(formData.get('code') ?? '');
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Código inválido', fieldErrors: { code: [parsed.error.issues[0]?.message ?? 'Código inválido'] } };
  const challengeToken = await challenge();
  let target: string;
  try {
    const result = await apiRequest<LoginSuccess>('/auth/2fa/verify', {
      method: 'POST',
      body: { challengeToken, code: parsed.data },
      authenticated: false,
    });
    target = await storeSession(result, String(formData.get('next') ?? ''));
    if (result.recoveryCodesRemaining !== undefined && result.recoveryCodesRemaining <= 3) {
      target = `${target}${target.includes('?') ? '&' : '?'}aviso=codigos-recuperacao`;
    }
  } catch (error) {
    restartIfExpired(error);
    return toActionError(error);
  }
  redirect(target);
}

/**
 * UC-A01 1.3 — confirma a configuração no primeiro login com 2FA obrigatório. A sessão fica
 * iniciada, mas os códigos de recuperação são mostrados antes de continuar.
 */
export async function confirmTwoFactorSetupLogin(
  _previous: ActionState<{ recoveryCodes: string[]; next: string }>,
  formData: FormData,
): Promise<ActionState<{ recoveryCodes: string[]; next: string }>> {
  const parsed = twoFactorCodeSchema.safeParse(formData.get('code') ?? '');
  if (!parsed.success || !/^\d{6}$/.test(parsed.data)) {
    return { ok: false, error: 'Indique o código de 6 dígitos da aplicação', fieldErrors: { code: ['Código de 6 dígitos'] } };
  }
  const challengeToken = await challenge();
  try {
    const result = await apiRequest<LoginSuccess>('/auth/2fa/setup/confirm', {
      method: 'POST',
      body: { challengeToken, code: parsed.data },
      authenticated: false,
    });
    const next = await storeSession(result, String(formData.get('next') ?? ''));
    return { ok: true, data: { recoveryCodes: result.recoveryCodes ?? [], next }, message: 'Verificação em dois passos ativada' };
  } catch (error) {
    restartIfExpired(error);
    return toActionError(error);
  }
}

/** Cancelar o passo 2FA e voltar ao login. */
export async function cancelTwoFactorLogin(): Promise<void> {
  (await cookies()).delete(MFA_COOKIE);
  redirect('/login');
}
