'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { fieldErrorsFromZod } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import type { CommandResult } from '@/features/transfers/actions/transfer-actions';
import type { ReceiptStatus } from '../types';

function toError(error: unknown): CommandResult {
  unstable_rethrow(error);
  if (isApiError(error)) return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
  console.error('[receipts] erro inesperado', error);
  return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' };
}

function invalid(issues: { path: PropertyKey[]; message: string }[]): CommandResult {
  return { ok: false, error: issues[0]?.message ?? 'Dados inválidos', fieldErrors: fieldErrorsFromZod(issues) };
}

function refresh(id?: string) {
  revalidatePath(ROUTES.receiving);
  if (id) revalidatePath(`${ROUTES.receiving}/${id}`);
  revalidatePath(ROUTES.stock);
  revalidatePath(ROUTES.dashboard);
}

const uuid = z.uuid('Identificador inválido');
const qty = z.number('Quantidade inválida').min(0, 'A quantidade não pode ser negativa').max(1e9);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const optionalDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida').optional();

const saveSchema = z.object({
  id: uuid.optional(),
  stockPointId: uuid,
  supplierId: uuid,
  documentType: z.enum(['DELIVERY_NOTE', 'INVOICE', 'INVOICE_RECEIPT']).optional(),
  documentNumber: optionalText(60),
  documentDate: optionalDate,
  expectedDate: optionalDate,
  receivedDate: optionalDate,
  orderNumber: optionalText(60),
  updateCostPrice: z.boolean(),
  notes: optionalText(1000),
  expected: z.boolean(),
  confirm: z.boolean(),
  keepRemainderOpen: z.boolean().optional(),
  lines: z
    .array(
      z.object({
        productId: uuid,
        expectedQty: qty.optional(),
        quantity: qty,
        rejectedQty: qty.optional(),
        unitCost: z.number('Custo inválido').min(0, 'O custo não pode ser negativo'),
        lotNumber: optionalText(60),
        expiryDate: optionalDate,
        notes: optionalText(250),
      }),
    )
    .min(1, 'Adicione pelo menos um produto')
    .max(500),
});

export type SaveReceiptInput = z.input<typeof saveSchema>;

const STATUS_MESSAGE: Partial<Record<ReceiptStatus, string>> = {
  EXPECTED: 'Receção prevista registada',
  IN_PROGRESS: 'Receção guardada (ainda não atualiza o stock)',
  PENDING_APPROVAL: 'Variação de custo acima do limite: a receção aguarda aprovação do Gestor de Stock',
  CONFIRMED: 'Receção confirmada — stock atualizado',
};

/** UC-T08 — guardar (e opcionalmente confirmar) uma receção de fornecedor. */
export async function saveReceipt(input: SaveReceiptInput): Promise<CommandResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...body } = parsed.data;
  try {
    const result = id
      ? await api.put<{ id: string; status: ReceiptStatus }>(`/supplier-receipts/${id}`, body)
      : await api.post<{ id: string; status: ReceiptStatus }>('/supplier-receipts', body);
    refresh(result.id);
    return { ok: true, id: result.id, message: STATUS_MESSAGE[result.status] ?? 'Receção guardada' };
  } catch (error) {
    return toError(error);
  }
}

type ReceiptCommand = 'confirm' | 'approve' | 'cancel' | 'void';

/** UC-T08 — confirmar, aprovar (A2), cancelar ou anular (A5, estorno). */
export async function runReceiptCommand(id: string, command: ReceiptCommand, options: { reason?: string; keepRemainderOpen?: boolean } = {}): Promise<CommandResult> {
  if (!uuid.safeParse(id).success || !['confirm', 'approve', 'cancel', 'void'].includes(command)) return { ok: false, error: 'Pedido inválido' };
  let body: unknown;
  if (command === 'cancel' || command === 'void') {
    const reason = z.string().trim().min(3, 'Indique o motivo (mínimo 3 caracteres)').max(500).safeParse(options.reason ?? '');
    if (!reason.success) return invalid(reason.error.issues);
    body = { reason: reason.data };
  } else if (command === 'confirm') {
    body = { keepRemainderOpen: options.keepRemainderOpen ?? false };
  }
  try {
    const result = await api.post<{ status: ReceiptStatus }>(`/supplier-receipts/${id}/${command}`, body);
    refresh(id);
    const message =
      command === 'cancel' ? 'Receção cancelada' : command === 'void' ? 'Receção anulada — o stock foi estornado' : (STATUS_MESSAGE[result.status] ?? 'Receção atualizada');
    return { ok: true, message };
  } catch (error) {
    return toError(error);
  }
}
