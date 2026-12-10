'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import type { CommandResult, Shortfall } from '@/features/transfers/actions/transfer-actions';
import { fieldErrorsFromZod } from '@/lib/action-state';
import { api, apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { toQueryString } from '@/lib/utils';
import type { RequisitionProductCandidate } from '../types';

function toCommandError(error: unknown): CommandResult {
  unstable_rethrow(error);
  if (isApiError(error)) {
    const details = error.details as { shortfalls?: Shortfall[] } | undefined;
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors, shortfalls: details?.shortfalls };
  }
  console.error('[requisitions] erro inesperado', error);
  return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' };
}

function invalid(issues: { path: PropertyKey[]; message: string }[]): CommandResult {
  return { ok: false, error: issues[0]?.message ?? 'Dados inválidos', fieldErrors: fieldErrorsFromZod(issues) };
}

function refresh(id?: string) {
  revalidatePath(ROUTES.requisitions);
  if (id) revalidatePath(`${ROUTES.requisitions}/${id}`);
  revalidatePath(ROUTES.transfers);
  revalidatePath(ROUTES.replenishment);
}

const uuid = z.uuid('Identificador inválido');
const qty = z.number('Quantidade inválida').min(0, 'A quantidade não pode ser negativa').max(1e9);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const reasonSchema = z.object({ reason: z.string().trim().min(3, 'Indique o motivo (mínimo 3 caracteres)').max(500) });

// ─── UC-T09 1–4 — Criar / editar ────────────────────────────────────────────

const saveSchema = z
  .object({
    id: uuid.optional(),
    requestingStockPointId: uuid,
    supplyingStockPointId: uuid,
    priority: z.enum(['NORMAL', 'URGENT']),
    neededBy: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida').optional(),
    justification: optionalText(1000),
    submit: z.boolean(),
    lines: z
      .array(
        z.object({
          productId: uuid,
          quantity: qty.min(0.001, 'Indique uma quantidade maior que zero'),
          notes: optionalText(250),
        }),
      )
      .min(1, 'Adicione pelo menos um produto')
      .max(500),
  })
  .refine((v) => v.requestingStockPointId !== v.supplyingStockPointId, {
    message: 'O ponto fornecedor tem de ser diferente do requisitante',
    path: ['supplyingStockPointId'],
  });

export type SaveRequisitionInput = z.input<typeof saveSchema>;

export async function saveRequisition(input: SaveRequisitionInput): Promise<CommandResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...body } = parsed.data;
  try {
    const result = id
      ? await api.put<{ id: string; status: string; number: string | null }>(`/requisitions/${id}`, body)
      : await api.post<{ id: string; status: string; number: string | null }>('/requisitions', body);
    refresh(result.id);
    return { ok: true, id: result.id, message: body.submit ? `Requisição ${result.number ?? ''} submetida ao ponto fornecedor` : 'Rascunho guardado' };
  } catch (error) {
    return toCommandError(error);
  }
}

/** Passo 2.2/3 — produtos com a disponibilidade no ponto fornecedor (detalhe só com acesso). */
export async function searchRequisitionProducts(query: {
  supplyingStockPointId: string;
  requestingStockPointId?: string;
  search?: string;
  productIds?: string[];
}): Promise<RequisitionProductCandidate[]> {
  const parsed = z
    .object({
      supplyingStockPointId: uuid,
      requestingStockPointId: uuid.optional(),
      search: z.string().trim().max(100).optional(),
      productIds: z.array(uuid).max(200).optional(),
    })
    .safeParse(query);
  if (!parsed.success) return [];
  const { productIds, ...rest } = parsed.data;
  try {
    return await api.get<RequisitionProductCandidate[]>(`/requisitions/products${toQueryString({ ...rest, productIds: productIds?.join(',') })}`);
  } catch (error) {
    unstable_rethrow(error);
    return [];
  }
}

// ─── Fluxo (passos 4–7, A1–A3) ───────────────────────────────────────────────

type SimpleCommand = 'submit' | 'start-analysis' | 'delete';
type ReasonCommand = 'refuse' | 'cancel';

const SIMPLE_MESSAGES: Record<SimpleCommand, string> = {
  submit: 'Requisição submetida ao ponto fornecedor',
  'start-analysis': 'Requisição em análise',
  delete: 'Rascunho eliminado',
};

const REASON_MESSAGES: Record<ReasonCommand, string> = {
  refuse: 'Requisição recusada',
  cancel: 'Requisição cancelada',
};

export async function runRequisitionCommand(id: string, command: SimpleCommand): Promise<CommandResult> {
  if (!uuid.safeParse(id).success || !(command in SIMPLE_MESSAGES)) return { ok: false, error: 'Pedido inválido' };
  try {
    if (command === 'delete') await apiRequest<void>(`/requisitions/${id}`, { method: 'DELETE' });
    else await api.post(`/requisitions/${id}/${command}`);
    refresh(id);
    return { ok: true, message: SIMPLE_MESSAGES[command] };
  } catch (error) {
    return toCommandError(error);
  }
}

export async function runRequisitionReasonCommand(id: string, command: ReasonCommand, reason: string): Promise<CommandResult> {
  if (!uuid.safeParse(id).success || !(command in REASON_MESSAGES)) return { ok: false, error: 'Pedido inválido' };
  const parsed = reasonSchema.safeParse({ reason });
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    await api.post(`/requisitions/${id}/${command}`, parsed.data);
    refresh(id);
    return { ok: true, message: REASON_MESSAGES[command] };
  } catch (error) {
    return toCommandError(error);
  }
}

const fulfilSchema = z.object({
  lines: z.array(z.object({ lineId: uuid, quantity: qty })).min(1).max(500),
  keepBalanceOpen: z.boolean(),
  comment: optionalText(500),
});

export type FulfilInput = z.input<typeof fulfilSchema>;

/** Passos 5–7 / A3 — atender: gera remessa Aprovada com stock reservado. */
export async function fulfilRequisition(id: string, input: FulfilInput): Promise<CommandResult> {
  const parsed = fulfilSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !parsed.success) return invalid(parsed.error?.issues ?? []);
  try {
    const result = await api.post<{ status: string; transferId: string; transferNumber: string }>(`/requisitions/${id}/fulfil`, parsed.data);
    refresh(id);
    return {
      ok: true,
      id: result.transferId,
      message: `${result.status === 'FULFILLED' ? 'Requisição atendida' : 'Requisição atendida parcialmente'} — remessa ${result.transferNumber} aprovada e stock reservado`,
    };
  } catch (error) {
    return toCommandError(error);
  }
}

/** A3 — fechar o saldo em aberto. */
export async function closeRequisitionBalance(id: string, comment?: string): Promise<CommandResult> {
  const parsed = optionalText(500).safeParse(comment);
  if (!uuid.safeParse(id).success || !parsed.success) return { ok: false, error: 'Pedido inválido' };
  try {
    await api.post(`/requisitions/${id}/close-balance`, { comment: parsed.data || undefined });
    refresh(id);
    return { ok: true, message: 'Saldo fechado — a requisição ficou concluída' };
  } catch (error) {
    return toCommandError(error);
  }
}

/** A2 — redirecionar o saldo para outro ponto fornecedor. */
export async function redirectRequisition(id: string, input: { supplyingStockPointId: string; comment?: string }): Promise<CommandResult> {
  const parsed = z.object({ supplyingStockPointId: uuid, comment: optionalText(500) }).safeParse(input);
  if (!uuid.safeParse(id).success || !parsed.success) return invalid(parsed.error?.issues ?? []);
  try {
    const result = await api.post<{ id: string; number: string }>(`/requisitions/${id}/redirect`, parsed.data);
    refresh(id);
    return { ok: true, id: result.id, message: `Saldo redirecionado na requisição ${result.number}` };
  } catch (error) {
    return toCommandError(error);
  }
}

/** A1 — duplicar para novo rascunho (opcionalmente com outro fornecedor). */
export async function duplicateRequisition(id: string, supplyingStockPointId?: string): Promise<CommandResult> {
  const parsed = uuid.optional().safeParse(supplyingStockPointId || undefined);
  if (!uuid.safeParse(id).success || !parsed.success) return { ok: false, error: 'Pedido inválido' };
  try {
    const result = await api.post<{ id: string }>(`/requisitions/${id}/duplicate`, { supplyingStockPointId: parsed.data });
    refresh(id);
    return { ok: true, id: result.id, message: 'Requisição duplicada como novo rascunho' };
  } catch (error) {
    return toCommandError(error);
  }
}
