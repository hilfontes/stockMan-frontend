'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { type ActionState, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';

const optionalQuantity = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().min(0, 'Não pode ser negativo').nullable(),
);

const itemSchema = z
  .object({ stockPointId: z.uuid(), minStock: optionalQuantity, maxStock: optionalQuantity })
  .refine((i) => i.minStock === null || i.maxStock === null || i.maxStock > i.minStock, {
    message: 'O máximo tem de ser superior ao mínimo',
  });

/** UC-S02 A2 — Mínimo/máximo por ponto de stock (vazio = usa o valor do produto). */
export async function setStockParameters(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const productId = z.uuid().safeParse(formData.get('productId'));
  if (!productId.success) return { ok: false, error: 'Produto inválido' };

  const pointIds = formData.getAll('stockPointId').map(String);
  const items = [];
  for (const stockPointId of pointIds) {
    const parsed = itemSchema.safeParse({
      stockPointId,
      minStock: formData.get(`min-${stockPointId}`),
      maxStock: formData.get(`max-${stockPointId}`),
    });
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Valores inválidos', fieldErrors: { [stockPointId]: [parsed.error.issues[0]?.message ?? ''] } };
    }
    items.push({ ...parsed.data, productId: productId.data });
  }
  if (!items.length) return { ok: false, error: 'Nada para guardar' };

  try {
    await api.put('/stock/parameters', { items });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(`/stock/${productId.data}`);
  return { ok: true, message: 'Parâmetros de stock guardados' };
}
