'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { getSession } from '@/lib/auth/session';
import { formDataToObject } from '@/lib/form-data';
import { businessUnitContactSchema, businessUnitSchema, stockPointSchema, userSchema } from '../schemas/admin.schema';
import type { User } from '../types';

const SP_FLAGS = ['sellable', 'canSendTransfers', 'canReceiveTransfers', 'canReceiveFromSuppliers'];
const BU_FLAGS = ['requiresInternalTransferApproval', 'blindReceiving', 'allowSelfApproval', 'requisitionStockVisible', 'requisitionStockVisibleToOperators', 'returnAutoApproveTransfers', 'salePricesIncludeTax'];

function invalid(issues: { path: PropertyKey[]; message: string }[]): ActionState {
  return { ok: false, error: 'Verifique os campos assinalados', fieldErrors: fieldErrorsFromZod(issues) };
}

function idFrom(formData: FormData): string | null {
  const parsed = z.uuid().safeParse(formData.get('id'));
  return parsed.success ? parsed.data : null;
}

/** Refresca a sessão (seletor de contexto) após alterações à estrutura. */
function revalidateStructure() {
  revalidatePath('/', 'layout');
}

// ── Unidades de Negócio (UC-S01) ───────────────────────────────────────────────

export async function saveBusinessUnit(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const id = idFrom(formData);
  // O Administrador da UN só altera os contactos (a API rejeita qualquer outro campo).
  if (id && (await getSession()).user.role !== 'SUPER_ADMIN') {
    const contacts = businessUnitContactSchema.safeParse(formDataToObject(formData, { nullable: true }));
    if (!contacts.success) return invalid(contacts.error.issues);
    try {
      await api.patch(`/business-units/${id}`, contacts.data);
    } catch (error) {
      return toActionError(error);
    }
    revalidateStructure();
    return { ok: true, message: 'Contactos da Unidade de Negócio guardados' };
  }

  const parsed = businessUnitSchema.safeParse(
    formDataToObject(formData, { booleans: BU_FLAGS, nullable: !!id }),
  );
  if (!parsed.success) return invalid(parsed.error.issues);
  let createdId: string | undefined;
  try {
    if (id) await api.patch(`/business-units/${id}`, parsed.data);
    else createdId = (await api.post<{ id: string }>('/business-units', parsed.data)).id;
  } catch (error) {
    return toActionError(error);
  }
  revalidateStructure();
  if (createdId) redirect(`${ROUTES.businessUnits}/${createdId}?criado=1`);
  return { ok: true, message: 'Unidade de Negócio guardada' };
}

// ── Pontos de Stock (UC-S02) ───────────────────────────────────────────────────

export async function saveStockPoint(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const id = idFrom(formData);
  const parsed = stockPointSchema.safeParse(formDataToObject(formData, { booleans: SP_FLAGS, nullable: !!id }));
  if (!parsed.success) return invalid(parsed.error.issues);
  let createdId: string | undefined;
  try {
    if (id) {
      const { businessUnitId: _ignored, ...changes } = parsed.data;
      await api.patch(`/stock-points/${id}`, changes);
    } else {
      if (!parsed.data.businessUnitId) return { ok: false, error: 'Escolha a Unidade de Negócio', fieldErrors: { businessUnitId: ['Obrigatório'] } };
      createdId = (await api.post<{ id: string }>('/stock-points', parsed.data)).id;
    }
  } catch (error) {
    return toActionError(error);
  }
  revalidateStructure();
  if (createdId) redirect(`${ROUTES.stockPoints}/${createdId}?criado=1`);
  return { ok: true, message: 'Ponto de Stock guardado' };
}

// ── Utilizadores (UC-S03) ──────────────────────────────────────────────────────

export async function saveUser(
  _previous: ActionState<{ id: string; activationUrl?: string }>,
  formData: FormData,
): Promise<ActionState<{ id: string; activationUrl?: string }>> {
  const id = idFrom(formData);
  const parsed = userSchema.safeParse(
    formDataToObject(formData, { booleans: ['allStockPoints', 'extendedSessionTimeout'], arrays: ['stockPointIds', 'permissions'] }),
  );
  if (!parsed.success) return invalid(parsed.error.issues) as ActionState<never>;
  if (!id && !parsed.data.email) return { ok: false, error: 'Indique o email', fieldErrors: { email: ['Obrigatório'] } };

  const { email, ...rest } = parsed.data;
  const payload = { ...rest, businessUnitId: rest.role === 'SUPER_ADMIN' ? undefined : rest.businessUnitId };
  let created: User | undefined;
  try {
    if (id) await api.patch(`/users/${id}`, payload);
    else created = await api.post<User>('/users', { ...payload, email });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.users);
  // O link de ativação só é devolvido na criação: mostra-o já no formulário.
  if (created) return { ok: true, data: { id: created.id, activationUrl: created.activationUrl }, message: 'Utilizador criado' };
  return { ok: true, message: 'Utilizador guardado' };
}

/** Reenvia o convite por email e devolve também o link de ativação (alternativa se o email não chegar). */
export async function resendInvitation(_previous: ActionState<string>, formData: FormData): Promise<ActionState<string>> {
  const id = idFrom(formData);
  if (!id) return { ok: false, error: 'Utilizador inválido' };
  try {
    const user = await api.post<User>(`/users/${id}/invitation`);
    return { ok: true, data: user.activationUrl, message: 'Novo convite enviado por email' };
  } catch (error) {
    return toActionError(error);
  }
}

// ── Estado (ativar / desativar) ────────────────────────────────────────────────

const RESOURCES = {
  'business-units': ROUTES.businessUnits,
  'stock-points': ROUTES.stockPoints,
  users: ROUTES.users,
} as const;

export async function changeStatus(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = z
    .object({ id: z.uuid(), status: z.enum(['ACTIVE', 'INACTIVE']), resource: z.enum(['business-units', 'stock-points', 'users']) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: 'Pedido inválido' };
  const { id, status, resource } = parsed.data;
  try {
    await api.patch(`/${resource}/${id}/status`, { status });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(RESOURCES[resource]);
  revalidatePath(`${RESOURCES[resource]}/${id}`);
  if (resource !== 'users') revalidateStructure();
  return { ok: true, message: status === 'ACTIVE' ? 'Reativado' : 'Desativado' };
}
