'use server';

import { redirect } from 'next/navigation';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { apiRequest } from '@/lib/api/client';
import { activateSchema } from '../schemas/auth.schema';

/** Ativação da conta a partir do link de convite (definição da palavra-passe). */
export async function activateAccount(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = activateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: 'Verifique os campos assinalados', fieldErrors: fieldErrorsFromZod(parsed.error.issues) };
  }
  try {
    await apiRequest('/auth/activate', {
      method: 'POST',
      body: { token: parsed.data.token, password: parsed.data.password },
      authenticated: false,
    });
  } catch (error) {
    return toActionError(error);
  }
  redirect('/login?ativada=1');
}
