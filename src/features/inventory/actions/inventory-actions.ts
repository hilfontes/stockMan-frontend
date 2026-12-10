'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { fieldErrorsFromZod } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import type { CommandResult } from '@/features/transfers/actions/transfer-actions';
import type { CounterOption, InventoryStatus } from '../types';

/** Resultado dos comandos de inventário (com as linhas sem motivo, quando aplicável). */
export type InventoryCommandResult = CommandResult & { status?: InventoryStatus; lineIds?: string[] };

function toError(error: unknown): InventoryCommandResult {
  unstable_rethrow(error);
  if (isApiError(error)) {
    const details = error.details as { lineIds?: string[] } | undefined;
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors, lineIds: details?.lineIds };
  }
  console.error('[inventory] erro inesperado', error);
  return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' };
}

function invalid(issues: { path: PropertyKey[]; message: string }[]): InventoryCommandResult {
  return { ok: false, error: issues[0]?.message ?? 'Dados inválidos', fieldErrors: fieldErrorsFromZod(issues) };
}

function refresh(id?: string) {
  revalidatePath(ROUTES.inventory);
  if (id) revalidatePath(`${ROUTES.inventory}/${id}`);
  revalidatePath(ROUTES.stock);
  revalidatePath(ROUTES.dashboard);
}

const uuid = z.uuid('Identificador inválido');
const qty = z.number('Quantidade inválida').min(0, 'A quantidade não pode ser negativa').max(1e9);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const optionalDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida').optional();

// ─── UC-S08 1–3 — Criar / editar rascunho ──────────────────────────────────

const saveSchema = z
  .object({
    id: uuid.optional(),
    stockPointId: uuid,
    type: z.enum(['TOTAL', 'CATEGORY', 'LIST', 'CYCLIC']),
    plannedDate: optionalDate,
    description: optionalText(500),
    blindCount: z.boolean(),
    blockMovements: z.boolean(),
    categoryIds: z.array(uuid).max(200).optional(),
    productIds: z.array(uuid).max(2000).optional(),
    cyclicCount: z.number().int('Indique um número inteiro').min(1, 'Indique pelo menos 1 produto').max(2000).optional(),
    counterIds: z.array(uuid).max(100),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'CATEGORY' && !v.categoryIds?.length) ctx.addIssue({ code: 'custom', message: 'Escolha pelo menos uma categoria', path: ['categoryIds'] });
    if (v.type === 'LIST' && !v.productIds?.length) ctx.addIssue({ code: 'custom', message: 'Adicione pelo menos um produto', path: ['productIds'] });
    if (v.type === 'CYCLIC' && !v.cyclicCount) ctx.addIssue({ code: 'custom', message: 'Indique o número de produtos a contar', path: ['cyclicCount'] });
  });

export type SaveInventoryInput = z.input<typeof saveSchema>;

export async function saveInventory(input: SaveInventoryInput): Promise<InventoryCommandResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, type, categoryIds, productIds, cyclicCount, ...rest } = parsed.data;
  const body = {
    ...rest,
    type,
    categoryIds: type === 'CATEGORY' ? categoryIds : undefined,
    productIds: type === 'LIST' ? productIds : undefined,
    cyclicCount: type === 'CYCLIC' ? cyclicCount : undefined,
  };
  try {
    const result = id
      ? await api.put<{ id: string; number: string | null; lines: number }>(`/inventories/${id}`, body)
      : await api.post<{ id: string; number: string | null; lines: number }>('/inventories', body);
    refresh(result.id);
    return { ok: true, id: result.id, message: `${id ? 'Rascunho atualizado' : `Inventário ${result.number ?? ''} criado`} com ${result.lines} linha(s) a contar` };
  } catch (error) {
    return toError(error);
  }
}

/** 2.6 — contadores elegíveis para o ponto de stock. */
export async function listInventoryCounters(stockPointId: string): Promise<CounterOption[]> {
  if (!uuid.safeParse(stockPointId).success) return [];
  try {
    return await api.get<CounterOption[]>(`/inventories/counters?stockPointId=${stockPointId}`);
  } catch (error) {
    unstable_rethrow(error);
    return [];
  }
}

// ─── UC-S08 4–6 — Contagem ──────────────────────────────────────────────────

const countsSchema = z.object({
  lines: z.array(z.object({ lineId: uuid, countedQty: qty.nullable() })).min(1, 'Nada para guardar').max(5000),
});

export async function saveInventoryCounts(id: string, lines: z.input<typeof countsSchema>['lines']): Promise<InventoryCommandResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: 'Pedido inválido' };
  const parsed = countsSchema.safeParse({ lines });
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    const result = await api.put<{ saved: number }>(`/inventories/${id}/counts`, parsed.data);
    refresh(id);
    return { ok: true, message: result.saved ? `${result.saved} contagem(ns) guardada(s)` : 'Sem alterações a guardar' };
  } catch (error) {
    return toError(error);
  }
}

const addLineSchema = z.object({
  productId: uuid,
  lotNumber: optionalText(60),
  expiryDate: optionalDate,
  countedQty: qty.optional(),
});

/** 5.3 — produto encontrado não previsto na lista. */
export async function addInventoryLine(id: string, input: z.input<typeof addLineSchema>): Promise<InventoryCommandResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: 'Pedido inválido' };
  const parsed = addLineSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    const result = await api.post<{ lineId: string }>(`/inventories/${id}/lines`, parsed.data);
    refresh(id);
    return { ok: true, id: result.lineId, message: 'Produto adicionado à contagem' };
  } catch (error) {
    return toError(error);
  }
}

type SimpleCommand = 'start' | 'approve';
type ReasonCommand = 'cancel' | 'return';

const MESSAGES: Record<string, string> = {
  start: 'Contagem iniciada — quantidades do sistema fixadas',
  approve: 'Regularização aprovada — stock ajustado',
  cancel: 'Inventário cancelado',
  return: 'Inventário devolvido para revisão',
  'close-count': 'Contagem concluída — inventário em revisão',
  recount: 'Recontagem pedida para as linhas selecionadas',
};

/** Comandos sem dados (iniciar contagem, aprovar). */
export async function runInventoryCommand(id: string, command: SimpleCommand): Promise<InventoryCommandResult> {
  if (!uuid.safeParse(id).success || !['start', 'approve'].includes(command)) return { ok: false, error: 'Pedido inválido' };
  try {
    const result = await api.post<{ status: InventoryStatus }>(`/inventories/${id}/${command}`);
    refresh(id);
    return { ok: true, status: result.status, message: MESSAGES[command] };
  } catch (error) {
    return toError(error);
  }
}

/** A3 — cancelar (motivo) e A2 — devolver com comentário. */
export async function runInventoryReasonCommand(id: string, command: ReasonCommand, text: string): Promise<InventoryCommandResult> {
  if (!uuid.safeParse(id).success || !['cancel', 'return'].includes(command)) return { ok: false, error: 'Pedido inválido' };
  const parsed = z
    .string()
    .trim()
    .min(3, command === 'cancel' ? 'Indique o motivo (mínimo 3 caracteres)' : 'Indique o comentário (mínimo 3 caracteres)')
    .max(500)
    .safeParse(text);
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    const body = command === 'cancel' ? { reason: parsed.data } : { comment: parsed.data };
    const result = await api.post<{ status: InventoryStatus }>(`/inventories/${id}/${command}`, body);
    refresh(id);
    return { ok: true, status: result.status, message: MESSAGES[command] };
  } catch (error) {
    return toError(error);
  }
}

/** 6 / A1 — concluir a contagem. */
export async function closeInventoryCount(id: string, uncountedPolicy: 'KEEP_SYSTEM' | 'ZERO'): Promise<InventoryCommandResult> {
  if (!uuid.safeParse(id).success || !['KEEP_SYSTEM', 'ZERO'].includes(uncountedPolicy)) return { ok: false, error: 'Pedido inválido' };
  try {
    const result = await api.post<{ status: InventoryStatus; uncounted: number }>(`/inventories/${id}/close-count`, { uncountedPolicy });
    refresh(id);
    return { ok: true, status: result.status, message: MESSAGES['close-count'] };
  } catch (error) {
    return toError(error);
  }
}

/** 8 — pedir recontagem das linhas selecionadas. */
export async function requestInventoryRecount(id: string, lineIds: string[]): Promise<InventoryCommandResult> {
  const parsed = z.object({ id: uuid, lineIds: z.array(uuid).min(1, 'Selecione pelo menos uma linha').max(5000) }).safeParse({ id, lineIds });
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    const result = await api.post<{ status: InventoryStatus }>(`/inventories/${id}/recount`, { lineIds: parsed.data.lineIds });
    refresh(id);
    return { ok: true, status: result.status, message: MESSAGES.recount };
  } catch (error) {
    return toError(error);
  }
}

/** 9–11 — regularizar (ou enviar para aprovação acima do limite — A2). */
export async function regularizeInventory(id: string, reasons: { lineId: string; reason: string }[]): Promise<InventoryCommandResult> {
  const parsed = z
    .object({ id: uuid, reasons: z.array(z.object({ lineId: uuid, reason: z.string().trim().max(250, 'Motivo demasiado longo (máx. 250)') })).max(5000) })
    .safeParse({ id, reasons });
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    const result = await api.post<{ status: InventoryStatus; differenceValue: number; movements?: number }>(`/inventories/${id}/regularize`, {
      reasons: parsed.data.reasons,
    });
    refresh(id);
    return {
      ok: true,
      status: result.status,
      message:
        result.status === 'PENDING_APPROVAL'
          ? 'O valor das diferenças excede o limite da UN: a regularização aguarda aprovação do Administrador da UN'
          : `Inventário regularizado — ${result.movements ?? 0} movimento(s) de ajuste criados`,
    };
  } catch (error) {
    return toError(error);
  }
}
