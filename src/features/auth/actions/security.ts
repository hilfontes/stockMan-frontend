'use server';

import { revalidatePath } from 'next/cache';
import { ROUTES } from '@/constants/routes';
import { type ActionState, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { qrFor } from '../qr';
import { twoFactorCodeSchema } from '../schemas/auth.schema';
import type { TwoFactorSetup } from '../types';

export interface SetupView extends TwoFactorSetup {
  qrDataUrl: string;
}

function codeError(error: unknown): ActionState<never> {
  if (isApiError(error) && ['INVALID_TWO_FACTOR_CODE', 'TWO_FACTOR_LOCKED'].includes(error.code ?? '')) {
    return { ok: false, error: error.message, fieldErrors: { code: [error.message] } };
  }
  if (isApiError(error) && error.code === 'CURRENT_PASSWORD_INCORRECT') {
    return { ok: false, error: error.message, fieldErrors: { password: [error.message] } };
  }
  return toActionError(error);
}

/** Ativar 2FA — passo 1: novo segredo (QR + chave manual). */
export async function startTwoFactor(): Promise<ActionState<SetupView>> {
  try {
    const setup = await api.post<TwoFactorSetup>('/auth/2fa/enable');
    return { ok: true, data: { ...setup, qrDataUrl: await qrFor(setup.otpauthUrl) } };
  } catch (error) {
    return toActionError(error);
  }
}

/** Ativar 2FA — passo 2: confirmar com um código; devolve os códigos de recuperação (mostrados uma vez). */
export async function confirmTwoFactor(_previous: ActionState<string[]>, formData: FormData): Promise<ActionState<string[]>> {
  const parsed = twoFactorCodeSchema.safeParse(formData.get('code') ?? '');
  if (!parsed.success || !/^\d{6}$/.test(parsed.data)) return { ok: false, error: 'Indique o código de 6 dígitos', fieldErrors: { code: ['Código de 6 dígitos'] } };
  try {
    // Sem revalidar aqui: a página é atualizada quando o utilizador fecha os códigos (mostrados uma vez).
    const result = await api.post<{ recoveryCodes: string[] }>('/auth/2fa/enable/confirm', { code: parsed.data });
    return { ok: true, data: result.recoveryCodes, message: 'Verificação em dois passos ativada' };
  } catch (error) {
    return codeError(error);
  }
}

export async function disableTwoFactor(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const code = twoFactorCodeSchema.safeParse(formData.get('code') ?? '');
  const password = String(formData.get('password') ?? '');
  if (!password) return { ok: false, error: 'Indique a password', fieldErrors: { password: ['Obrigatório'] } };
  if (!code.success) return { ok: false, error: 'Indique um código válido', fieldErrors: { code: [code.error.issues[0]?.message ?? 'Código inválido'] } };
  try {
    await api.post('/auth/2fa/disable', { password, code: code.data });
  } catch (error) {
    return codeError(error);
  }
  revalidatePath(ROUTES.security);
  return { ok: true, message: 'Verificação em dois passos desativada' };
}

export async function regenerateRecoveryCodes(_previous: ActionState<string[]>, formData: FormData): Promise<ActionState<string[]>> {
  const password = String(formData.get('password') ?? '');
  if (!password) return { ok: false, error: 'Indique a password', fieldErrors: { password: ['Obrigatório'] } };
  try {
    const result = await api.post<{ recoveryCodes: string[] }>('/auth/2fa/recovery-codes', { password });
    revalidatePath(ROUTES.security);
    return { ok: true, data: result.recoveryCodes, message: 'Novos códigos gerados. Os anteriores deixaram de funcionar.' };
  } catch (error) {
    return codeError(error);
  }
}

/** "Terminar as outras sessões". */
export async function endOtherSessions(_previous: ActionState): Promise<ActionState> {
  try {
    const result = await api.post<{ ended: number }>('/auth/sessions/end-others');
    revalidatePath(ROUTES.security);
    return { ok: true, message: result.ended ? `${result.ended} sessão(ões) terminada(s)` : 'Não havia outras sessões ativas' };
  } catch (error) {
    return toActionError(error);
  }
}

/** UC-A03 — "Manter sessão ativa" e atividade detetada no browser. */
export async function keepSessionAlive(): Promise<{ idleMinutes: number; warningMinutes: number } | null> {
  try {
    return await api.post<{ idleMinutes: number; warningMinutes: number }>('/auth/keep-alive');
  } catch (error) {
    if (isApiError(error)) return null;
    throw error;
  }
}
