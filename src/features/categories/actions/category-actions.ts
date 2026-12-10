'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { api, apiRequest } from '@/lib/api/client';
import { categoryFieldsSchema, validateImage } from '../schemas/category.schema';

function revalidateCatalog() {
  revalidatePath('/catalogo/categorias');
  revalidatePath('/dashboard');
  revalidatePath('/stock');
}

/** UC-S04 — Criar categoria (multipart; imagem obrigatória no 1.º nível — validado também na API). */
export async function createCategory(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = categoryFieldsSchema.safeParse(Object.fromEntries(formData));
  const image = validateImage(formData.get('image'));
  if (!parsed.success || image.error) {
    return {
      ok: false,
      error: 'Verifique os campos assinalados',
      fieldErrors: { ...(parsed.success ? {} : fieldErrorsFromZod(parsed.error.issues)), ...(image.error ? { image: [image.error] } : {}) },
    };
  }
  if (!parsed.data.parentId && !image.file) {
    return { ok: false, error: 'A imagem é obrigatória para categorias de 1.º nível', fieldErrors: { image: ['Selecione uma imagem'] } };
  }

  const body = new FormData();
  for (const [key, value] of Object.entries(parsed.data)) if (value) body.set(key, value);
  if (image.file) body.set('image', image.file, image.file.name);

  try {
    await apiRequest('/categories', { method: 'POST', body });
  } catch (error) {
    return toActionError(error);
  }
  revalidateCatalog();
  return { ok: true, message: 'Categoria criada' };
}

/** UC-S04 A1/A2 — Editar dados e, opcionalmente, substituir a imagem. */
export async function updateCategory(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const id = z.uuid().safeParse(formData.get('id'));
  const parsed = categoryFieldsSchema.safeParse(Object.fromEntries(formData));
  const image = validateImage(formData.get('image'));
  if (!id.success) return { ok: false, error: 'Categoria inválida' };
  if (!parsed.success || image.error) {
    return {
      ok: false,
      error: 'Verifique os campos assinalados',
      fieldErrors: { ...(parsed.success ? {} : fieldErrorsFromZod(parsed.error.issues)), ...(image.error ? { image: [image.error] } : {}) },
    };
  }

  try {
    if (image.file) {
      const body = new FormData();
      body.set('image', image.file, image.file.name);
      await apiRequest(`/categories/${id.data}/image`, { method: 'PUT', body });
    }
    await api.patch(`/categories/${id.data}`, {
      name: parsed.data.name,
      code: parsed.data.code ?? null,
      description: parsed.data.description ?? null,
      parentId: parsed.data.parentId ?? null,
    });
  } catch (error) {
    return toActionError(error);
  }
  revalidateCatalog();
  return { ok: true, message: 'Categoria atualizada' };
}

/** UC-S04 A3 — Desativar (movendo os produtos ativos) ou reativar. */
export async function changeCategoryStatus(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = z
    .object({
      id: z.uuid(),
      status: z.enum(['ACTIVE', 'INACTIVE']),
      targetCategoryId: z
        .string()
        .optional()
        .transform((v) => (v ? v : undefined))
        .pipe(z.uuid().optional()),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: 'Pedido inválido' };

  try {
    await api.patch(`/categories/${parsed.data.id}/status`, {
      status: parsed.data.status,
      targetCategoryId: parsed.data.targetCategoryId,
    });
  } catch (error) {
    return toActionError(error);
  }
  revalidateCatalog();
  return { ok: true, message: parsed.data.status === 'ACTIVE' ? 'Categoria reativada' : 'Categoria desativada' };
}

/** UC-S04 A4 — Nova ordem da faixa de categorias. */
export async function reorderCategories(ids: string[]): Promise<ActionState> {
  const parsed = z.array(z.uuid()).min(1).max(500).safeParse(ids);
  if (!parsed.success) return { ok: false, error: 'Ordem inválida' };
  try {
    await api.patch('/categories/order', { ids: parsed.data });
  } catch (error) {
    return toActionError(error);
  }
  revalidateCatalog();
  return { ok: true };
}
