'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';

const unitSchema = z.object({
  code: z.string().trim().regex(/^[A-Za-z0-9]{1,6}$/, '1 a 6 letras ou números').transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(40),
});

export async function createUnitOfMeasure(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = unitSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: 'Verifique os campos', fieldErrors: fieldErrorsFromZod(parsed.error.issues) };
  try {
    await api.post('/units-of-measure', parsed.data);
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.settings);
  return { ok: true, message: `Unidade ${parsed.data.code} criada` };
}
