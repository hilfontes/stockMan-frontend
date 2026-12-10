'use server';

import { z } from 'zod';
import { api } from '@/lib/api/client';
import { toActionError, type ActionState } from '@/lib/action-state';

const preferencesSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']).optional(),
  locale: z.enum(['pt', 'en']).optional(),
});

/** UC-S13 — Guarda o tema/idioma no perfil para os próximos acessos. */
export async function updatePreferences(input: z.infer<typeof preferencesSchema>): Promise<ActionState> {
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Preferência inválida' };
  try {
    await api.patch('/users/me/preferences', parsed.data);
    return { ok: true };
  } catch (error) {
    return toActionError(error);
  }
}
