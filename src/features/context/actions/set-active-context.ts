'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { env } from '@/env';
import { CONTEXT_COOKIE } from '@/lib/auth/cookies';

const contextSchema = z.object({ bu: z.uuid().optional(), sp: z.uuid().optional() });

/** Seletor de contexto (00-visao-geral 5.1.2). A API volta a validar o acesso em cada pedido. */
export async function setActiveContext(input: { bu?: string; sp?: string }): Promise<void> {
  const parsed = contextSchema.safeParse(input);
  const store = await cookies();
  if (!parsed.success || (!parsed.data.bu && !parsed.data.sp)) {
    store.delete(CONTEXT_COOKIE);
  } else {
    store.set(CONTEXT_COOKIE, JSON.stringify(parsed.data), {
      httpOnly: true,
      secure: env.COOKIE_SECURE,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  revalidatePath('/', 'layout');
}
