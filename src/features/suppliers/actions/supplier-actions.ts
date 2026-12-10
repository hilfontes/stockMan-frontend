'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { supplierFormSchema } from '../schemas/supplier.schema';
import type { Supplier } from '../types';

function invalid(issues: { path: PropertyKey[]; message: string }[]): ActionState {
  return { ok: false, error: 'Verifique os campos assinalados', fieldErrors: fieldErrorsFromZod(issues) };
}

function formInput(formData: FormData): Record<string, unknown> {
  return Object.fromEntries([...formData.entries()].filter(([key]) => !key.startsWith('$') && key !== 'id'));
}

/** UC-S14 — Novo fornecedor (código "FOR-0001" automático quando vazio). */
export async function createSupplier(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = supplierFormSchema.safeParse(formInput(formData));
  if (!parsed.success) return invalid(parsed.error.issues);

  let supplier: Supplier;
  try {
    supplier = await api.post<Supplier>('/suppliers', parsed.data);
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.suppliers);
  redirect(`${ROUTES.suppliers}/${supplier.id}?criado=1`);
}

/** UC-S14 A1 — Editar fornecedor. */
export async function updateSupplier(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const id = z.uuid().safeParse(formData.get('id'));
  if (!id.success) return { ok: false, error: 'Fornecedor inválido' };
  const parsed = supplierFormSchema.safeParse(formInput(formData));
  if (!parsed.success) return invalid(parsed.error.issues);

  const { code, name, nif, ...optional } = parsed.data;
  try {
    await api.patch(`/suppliers/${id.data}`, {
      code,
      name,
      nif,
      // campos opcionais vazios → null para limpar o valor
      contactName: optional.contactName ?? null,
      phone: optional.phone ?? null,
      email: optional.email ?? null,
      address: optional.address ?? null,
      country: optional.country ?? null,
      province: optional.province ?? null,
      leadTimeDays: optional.leadTimeDays ?? null,
      notes: optional.notes ?? null,
    });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.suppliers);
  revalidatePath(`${ROUTES.suppliers}/${id.data}`);
  return { ok: true, message: 'Fornecedor guardado' };
}

/** UC-S14 A2 — Desativar / reativar. */
export async function changeSupplierStatus(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = z.object({ id: z.uuid(), status: z.enum(['ACTIVE', 'INACTIVE']) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: 'Pedido inválido' };
  try {
    await api.patch(`/suppliers/${parsed.data.id}/status`, { status: parsed.data.status });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.suppliers);
  revalidatePath(`${ROUTES.suppliers}/${parsed.data.id}`);
  return { ok: true, message: parsed.data.status === 'ACTIVE' ? 'Fornecedor reativado' : 'Fornecedor desativado' };
}
