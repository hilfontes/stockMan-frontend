'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { fieldErrorsFromZod } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { toQueryString } from '@/lib/utils';
import type { CommandResult, Shortfall } from '@/features/transfers/actions/transfer-actions';
import type { ReturnStockResult, SupplierReturnStatus } from '../types';

function toError(error: unknown): CommandResult {
  unstable_rethrow(error);
  if (isApiError(error)) {
    const details = error.details as { shortfalls?: Shortfall[] } | undefined;
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors, shortfalls: details?.shortfalls };
  }
  console.error('[returns] erro inesperado', error);
  return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' };
}

function invalid(issues: { path: PropertyKey[]; message: string }[]): CommandResult {
  return { ok: false, error: issues[0]?.message ?? 'Dados inválidos', fieldErrors: fieldErrorsFromZod(issues) };
}

function refresh(id?: string) {
  revalidatePath(ROUTES.returns);
  if (id) revalidatePath(`${ROUTES.returns}/${id}`);
  revalidatePath(ROUTES.stock);
  revalidatePath(ROUTES.movements);
  revalidatePath(ROUTES.dashboard);
}

const uuid = z.uuid('Identificador inválido');
const optionalText = (max: number) => z.string().trim().max(max).optional();
const reasonText = z.string().trim().min(3, 'Indique o motivo (mínimo 3 caracteres)').max(500);

// ─── UC-T10 — Devolução a Fornecedor ────────────────────────────────────────

const saveSchema = z.object({
  id: uuid.optional(),
  stockPointId: uuid,
  supplierId: uuid,
  receiptId: uuid.optional(),
  reason: z.enum(['DEFECT', 'EXPIRY', 'EXCESS', 'SUPPLY_ERROR', 'OTHER'], 'Indique o motivo da devolução'),
  notes: optionalText(1000),
  submit: z.boolean(),
  lines: z
    .array(
      z.object({
        productId: uuid,
        receiptLineId: uuid.optional(),
        lotNumber: optionalText(60),
        quantity: z.number('Quantidade inválida').min(0.001, 'Indique uma quantidade maior que zero').max(1e9),
        notes: optionalText(250),
      }),
    )
    .min(1, 'Indique pelo menos um produto a devolver')
    .max(500),
});

export type SaveSupplierReturnInput = z.input<typeof saveSchema>;

const STATUS_MESSAGE: Partial<Record<SupplierReturnStatus, string>> = {
  DRAFT: 'Rascunho guardado (ainda sem efeito no stock)',
  PENDING_APPROVAL: 'Devolução submetida — valor acima do limite da UN: aguarda aprovação do Administrador da UN',
  APPROVED: 'Devolução submetida e aprovada — pronta para expedição',
};

/** UC-T10 1–5 — guardar (e opcionalmente submeter) uma devolução a fornecedor. */
export async function saveSupplierReturn(input: SaveSupplierReturnInput): Promise<CommandResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...body } = parsed.data;
  try {
    const result = id
      ? await api.put<{ id: string; status: SupplierReturnStatus }>(`/returns/${id}`, body)
      : await api.post<{ id: string; status: SupplierReturnStatus }>('/returns', body);
    refresh(result.id);
    return { ok: true, id: result.id, message: STATUS_MESSAGE[result.status] ?? 'Devolução guardada' };
  } catch (error) {
    return toError(error);
  }
}

type ReturnCommand = 'submit' | 'approve' | 'reject' | 'ship' | 'cancel';
const COMMANDS: ReturnCommand[] = ['submit', 'approve', 'reject', 'ship', 'cancel'];

/** UC-T10 4–6 — submeter, aprovar/rejeitar, confirmar a saída ou cancelar. */
export async function runReturnCommand(id: string, command: ReturnCommand, options: { reason?: string; comment?: string } = {}): Promise<CommandResult> {
  if (!uuid.safeParse(id).success || !COMMANDS.includes(command)) return { ok: false, error: 'Pedido inválido' };
  let body: unknown = {};
  if (command === 'reject' || command === 'cancel') {
    const reason = reasonText.safeParse(options.reason ?? '');
    if (!reason.success) return invalid(reason.error.issues);
    body = { reason: reason.data };
  } else if (command === 'approve') {
    const comment = optionalText(500).safeParse(options.comment || undefined);
    body = { comment: comment.success ? comment.data : undefined };
  }
  try {
    const result = await api.post<{ status: SupplierReturnStatus }>(`/returns/${id}/${command}`, body);
    refresh(id);
    const message =
      command === 'ship'
        ? 'Saída confirmada — stock atualizado. Imprima a Nota de Devolução.'
        : command === 'approve'
          ? 'Devolução aprovada — pronta para expedição'
          : command === 'reject'
            ? 'Devolução rejeitada'
            : command === 'cancel'
              ? 'Devolução cancelada'
              : (STATUS_MESSAGE[result.status] ?? 'Devolução submetida');
    return { ok: true, message };
  } catch (error) {
    return toError(error);
  }
}

const resolveSchema = z.object({
  resolution: z.enum(['CREDIT_NOTE', 'REPLACEMENT', 'NO_COMPENSATION'], 'Escolha a resolução'),
  note: optionalText(1000),
});

/** UC-T10 7 — resolução com o fornecedor (informativa). */
export async function resolveSupplierReturn(id: string, input: z.input<typeof resolveSchema>): Promise<CommandResult> {
  const parsed = resolveSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !parsed.success) return invalid(parsed.error?.issues ?? []);
  try {
    await api.post(`/returns/${id}/resolution`, { resolution: parsed.data.resolution, note: parsed.data.note || undefined });
    refresh(id);
    return { ok: true, message: 'Resolução registada' };
  } catch (error) {
    return toError(error);
  }
}

/** Regista a impressão da Nota de Devolução (Original / 2.ª via). */
export async function recordReturnNotePrint(id: string): Promise<CommandResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: 'Pedido inválido' };
  try {
    await api.post(`/returns/${id}/prints`);
    revalidatePath(`${ROUTES.returns}/${id}`);
    return { ok: true };
  } catch (error) {
    return toError(error);
  }
}

/** Stock disponível, lotes e limite de aprovação do ponto (formulário). */
export async function fetchReturnStock(stockPointId: string, productIds: string[]): Promise<ReturnStockResult | null> {
  const parsed = z.object({ stockPointId: uuid, productIds: z.array(uuid).max(200) }).safeParse({ stockPointId, productIds });
  if (!parsed.success) return null;
  try {
    return await api.get<ReturnStockResult>(`/returns/stock${toQueryString({ stockPointId, productIds: parsed.data.productIds.join(',') })}`);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

// ─── UC-T10 — Retorno ao Ponto de Origem ────────────────────────────────────

const transferReturnSchema = z.object({
  transferId: uuid,
  reason: z.enum(['DAMAGED', 'WRONG_SHIPMENT', 'REFUSED', 'OTHER'], 'Indique o motivo do retorno'),
  notes: optionalText(1000),
  lines: z
    .array(
      z.object({
        productId: uuid,
        lotNumber: optionalText(60),
        quantity: z.number('Quantidade inválida').min(0.001, 'Indique uma quantidade maior que zero').max(1e9),
      }),
    )
    .min(1, 'Indique pelo menos uma quantidade a devolver')
    .max(500),
});

export type TransferReturnInput = z.input<typeof transferReturnSchema>;

/** UC-T10 Retorno 2–3 — cria a remessa do tipo Retorno. */
export async function createTransferReturn(input: TransferReturnInput): Promise<CommandResult> {
  const parsed = transferReturnSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    const result = await api.post<{ id: string; number: string; status: 'APPROVED' | 'SUBMITTED' }>('/returns/transfer-returns', parsed.data);
    revalidatePath(ROUTES.transfers);
    revalidatePath(`${ROUTES.transfers}/${parsed.data.transferId}`);
    revalidatePath(ROUTES.returns);
    revalidatePath(ROUTES.dashboard);
    return {
      ok: true,
      id: result.id,
      message:
        result.status === 'APPROVED'
          ? `Retorno ${result.number} criado e aprovado — stock reservado, pronto para expedição`
          : `Retorno ${result.number} criado e submetido — aguarda aprovação`,
    };
  } catch (error) {
    return toError(error);
  }
}
