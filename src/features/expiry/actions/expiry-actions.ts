'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { api } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';

export type CommandResult = { ok: true; message: string } | { ok: false; error: string };

/** UC-S11 Validades 4 — marcar/desmarcar lotes em promoção (informativo). */
export async function setLotsPromotion(ids: string[], onPromotion: boolean): Promise<CommandResult> {
  const parsed = z.array(z.uuid()).min(1).max(100).safeParse(ids);
  if (!parsed.success || typeof onPromotion !== 'boolean') return { ok: false, error: 'Selecione os lotes' };
  let done = 0;
  const failures: string[] = [];
  for (const id of parsed.data) {
    try {
      await api.patch(`/expiry/lots/${id}/promotion`, { onPromotion });
      done++;
    } catch (error) {
      unstable_rethrow(error);
      failures.push(isApiError(error) ? error.message : 'erro inesperado');
    }
  }
  revalidatePath(ROUTES.expiry);
  if (!done) return { ok: false, error: failures[0] ?? 'Não foi possível atualizar os lotes' };
  const verb = onPromotion ? 'marcado(s) em promoção' : 'retirado(s) da promoção';
  return { ok: true, message: `${done} lote(s) ${verb}${failures.length ? ` · ${failures.length} falharam: ${failures[0]}` : ''}` };
}
