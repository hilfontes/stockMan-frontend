'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { env } from '@/env';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { apiRequest } from '@/lib/api/client';
import { MFA_COOKIE } from '@/lib/auth/cookies';
import { ROUTES } from '@/constants/routes';
import { loginSchema } from '../schemas/auth.schema';
import { storeSession } from '../session-cookie';
import type { LoginResult } from '../types';

/** UC-A01 — Iniciar sessão: token direto, ou desafio 2FA (página /login/2fa). */
export async function login(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, error: 'Verifique os campos assinalados', fieldErrors: fieldErrorsFromZod(parsed.error.issues) };
  }
  const next = String(formData.get('next') ?? '');

  let target: string;
  try {
    const result = await apiRequest<LoginResult>('/auth/login', { method: 'POST', body: parsed.data, authenticated: false });
    if ('twoFactorRequired' in result) {
      (await cookies()).set(MFA_COOKIE, result.challengeToken, {
        httpOnly: true,
        secure: env.COOKIE_SECURE,
        sameSite: 'lax',
        path: '/',
        maxAge: result.challengeExpiresIn,
      });
      const params = new URLSearchParams();
      if (result.setupRequired) params.set('configurar', '1');
      if (next) params.set('next', next);
      const query = params.toString();
      target = query ? `${ROUTES.twoFactor}?${query}` : ROUTES.twoFactor;
    } else {
      target = await storeSession(result, next);
    }
  } catch (error) {
    return toActionError(error);
  }
  redirect(target);
}
