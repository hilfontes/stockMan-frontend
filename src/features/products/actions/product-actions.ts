'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { productFormInput, productFormSchema } from '../schemas/product.schema';
import type { Product } from '../types';

function invalid(issues: { path: PropertyKey[]; message: string }[]): ActionState {
  return { ok: false, error: 'Verifique os campos assinalados', fieldErrors: fieldErrorsFromZod(issues) };
}

/** UC-S05 — Criar produto (SKU automático quando vazio). */
export async function createProduct(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = productFormSchema.safeParse(productFormInput(formData));
  if (!parsed.success) return invalid(parsed.error.issues);

  let product: Product;
  try {
    product = await api.post<Product>('/products', parsed.data);
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.products.list);
  redirect(`${ROUTES.products.edit(product.id)}?criado=1`);
}

/** UC-S05 A1 — Editar produto. */
export async function updateProduct(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const id = z.uuid().safeParse(formData.get('id'));
  if (!id.success) return { ok: false, error: 'Produto inválido' };
  const parsed = productFormSchema.safeParse(productFormInput(formData));
  if (!parsed.success) return invalid(parsed.error.issues);

  const { salePrice, vatRate, defaultMaxStock, brand, description, ...rest } = parsed.data;
  try {
    await api.patch(`/products/${id.data}`, {
      ...rest,
      // campos opcionais vazios → null para limpar o valor
      salePrice: salePrice ?? null,
      vatRate: vatRate ?? null,
      defaultMaxStock: defaultMaxStock ?? null,
      brand: brand ?? null,
      description: description ?? null,
    });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.products.list);
  revalidatePath(ROUTES.products.edit(id.data));
  return { ok: true, message: 'Produto guardado' };
}

/** UC-S05 A2 — Desativar / reativar. */
export async function changeProductStatus(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = z.object({ id: z.uuid(), status: z.enum(['ACTIVE', 'INACTIVE']) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: 'Pedido inválido' };
  try {
    await api.patch(`/products/${parsed.data.id}/status`, { status: parsed.data.status });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.products.list);
  revalidatePath(ROUTES.products.edit(parsed.data.id));
  return { ok: true, message: parsed.data.status === 'ACTIVE' ? 'Produto reativado' : 'Produto desativado' };
}
