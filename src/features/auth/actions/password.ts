'use server';

import { redirect } from 'next/navigation';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { api, apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { changePasswordSchema, forgotPasswordSchema, resetPasswordSchema } from '../schemas/auth.schema';

function invalid(issues: { path: PropertyKey[]; message: string }[]): ActionState<never> {
  return { ok: false, error: 'Verifique os campos assinalados', fieldErrors: fieldErrorsFromZod(issues) };
}

/** Mensagens por regra devolvidas pela API (WEAK_PASSWORD). */
function passwordError(error: unknown): ActionState<never> | null {
  if (isApiError(error) && error.code === 'WEAK_PASSWORD') {
    const messages = (error.details as { messages?: string[] } | undefined)?.messages ?? [error.message];
    return { ok: false, error: 'A password não cumpre os requisitos', fieldErrors: { password: messages } };
  }
  return null;
}

/** UC-A02 1–5 — resposta sempre genérica (sem revelar se o email existe). */
export async function requestPasswordReset(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    const result = await apiRequest<{ message: string }>('/auth/password/forgot', { method: 'POST', body: parsed.data, authenticated: false });
    return { ok: true, message: result.message };
  } catch (error) {
    return toActionError(error);
  }
}

/** UC-A02 9–14 — nova password com o token do email; volta ao login. */
export async function resetPassword(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error.issues);
  let locked = false;
  try {
    const result = await apiRequest<{ email: string; locked: boolean }>('/auth/password/reset', {
      method: 'POST',
      body: { token: parsed.data.token, password: parsed.data.password },
      authenticated: false,
    });
    locked = result.locked;
  } catch (error) {
    return passwordError(error) ?? toActionError(error);
  }
  redirect(locked ? '/login?redefinida=bloqueada' : '/login?redefinida=1');
}

/** "Alterar password" no perfil (exige a atual; as outras sessões terminam). */
export async function changePassword(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    await api.post('/auth/password/change', { currentPassword: parsed.data.currentPassword, newPassword: parsed.data.password });
  } catch (error) {
    if (isApiError(error) && error.code === 'CURRENT_PASSWORD_INCORRECT') {
      return { ok: false, error: error.message, fieldErrors: { currentPassword: [error.message] } };
    }
    return passwordError(error) ?? toActionError(error);
  }
  return { ok: true, message: 'Password alterada. As outras sessões abertas foram terminadas e foi enviado um email de confirmação.' };
}
