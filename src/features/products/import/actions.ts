'use server';

import { revalidatePath } from 'next/cache';
import { ROUTES } from '@/constants/routes';
import { type ActionState, toActionError } from '@/lib/action-state';
import { apiRequest } from '@/lib/api/client';
import { type ImportOutcome, type ImportPreview, MAX_IMPORT_MB } from './types';

function fileFrom(formData: FormData): { file?: File; error?: string } {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: 'Selecione o ficheiro Excel (.xlsx) ou CSV a importar' };
  if (!/\.(xlsx|csv)$/i.test(file.name)) return { error: 'Formato não suportado: use um ficheiro Excel (.xlsx) ou CSV' };
  if (file.size > MAX_IMPORT_MB * 1024 * 1024) return { error: `O ficheiro excede ${MAX_IMPORT_MB} MB` };
  return { file };
}

async function send<T>(path: string, formData: FormData): Promise<ActionState<T>> {
  const { file, error } = fileFrom(formData);
  if (!file) return { ok: false, error: error! };
  const body = new FormData();
  body.set('file', file, file.name);
  try {
    const data = await apiRequest<T>(path, { method: 'POST', body });
    return { ok: true, data };
  } catch (e) {
    return toActionError(e);
  }
}

/** UC-S05 A3 passo 3 — Pré-visualização (nada é gravado). */
export async function previewProductImport(formData: FormData): Promise<ActionState<ImportPreview>> {
  return send<ImportPreview>('/products/import/preview', formData);
}

/** UC-S05 A3 passo 4 — Importa as linhas válidas (o ficheiro é validado de novo com os dados atuais). */
export async function confirmProductImport(formData: FormData): Promise<ActionState<ImportOutcome>> {
  const result = await send<ImportOutcome>('/products/import', formData);
  if (result?.ok) revalidatePath(ROUTES.products.list);
  return result;
}
