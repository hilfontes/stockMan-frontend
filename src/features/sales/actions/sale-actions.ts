'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { fieldErrorsFromZod } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { toQueryString } from '@/lib/utils';
import type { SaleProduct, Shortfall } from '../types';

export type CommandResult =
  | { ok: true; id?: string; number?: string; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]>; shortfalls?: Shortfall[] };

function toCommandError(error: unknown): CommandResult {
  unstable_rethrow(error);
  if (isApiError(error)) {
    const details = error.details as { shortfalls?: Shortfall[] } | undefined;
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors, shortfalls: details?.shortfalls };
  }
  console.error('[sales] erro inesperado', error);
  return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' };
}

function invalid(issues: { path: PropertyKey[]; message: string }[]): CommandResult {
  return { ok: false, error: issues[0]?.message ?? 'Dados inválidos', fieldErrors: fieldErrorsFromZod(issues) };
}

function refresh(id?: string) {
  revalidatePath(ROUTES.sales);
  if (id) revalidatePath(`${ROUTES.sales}/${id}`);
  revalidatePath(ROUTES.stock);
  revalidatePath(ROUTES.movements);
  revalidatePath(ROUTES.dashboard);
}

const uuid = z.uuid('Identificador inválido');
const optionalText = (max: number) => z.string().trim().max(max).optional();

const saleSchema = z.object({
  stockPointId: uuid,
  customerName: optionalText(150),
  customerNif: optionalText(30),
  customerPhone: optionalText(30),
  paymentMethod: z.enum(['CASH', 'CARD', 'TRANSFER', 'OTHER'], 'Escolha a forma de pagamento'),
  notes: optionalText(1000),
  lines: z
    .array(
      z.object({
        productId: uuid,
        quantity: z.number('Quantidade inválida').min(0.001, 'Indique uma quantidade maior que zero').max(1e9),
        unitPrice: z.number('Preço inválido').min(0, 'O preço não pode ser negativo').max(1e12),
        discountPct: z.number('Desconto inválido').min(0, 'O desconto não pode ser negativo').max(100, 'O desconto não pode passar de 100%').optional(),
      }),
    )
    .min(1, 'Adicione pelo menos um produto')
    .max(300),
});

export type CreateSaleInput = z.input<typeof saleSchema>;

/** Regista a venda: o stock sai de imediato. */
export async function createSale(input: CreateSaleInput): Promise<CommandResult> {
  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    const result = await api.post<{ id: string; number: string }>('/sales', parsed.data);
    refresh(result.id);
    return { ok: true, id: result.id, number: result.number, message: `Venda ${result.number} registada — stock atualizado` };
  } catch (error) {
    return toCommandError(error);
  }
}

/** Pesquisa de produtos com preço e disponível no ponto. */
export async function searchSaleProducts(query: { stockPointId: string; search?: string; productIds?: string[] }): Promise<SaleProduct[]> {
  const parsed = z
    .object({ stockPointId: uuid, search: z.string().trim().max(100).optional(), productIds: z.array(uuid).max(200).optional() })
    .safeParse(query);
  if (!parsed.success) return [];
  const { productIds, ...rest } = parsed.data;
  try {
    return await api.get<SaleProduct[]>(`/sales/products${toQueryString({ ...rest, productIds: productIds?.join(',') })}`);
  } catch (error) {
    unstable_rethrow(error);
    return [];
  }
}

/** Anula a venda e devolve o stock. */
export async function cancelSale(id: string, reason: string): Promise<CommandResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: 'Pedido inválido' };
  const parsed = z.object({ reason: z.string().trim().min(3, 'Indique o motivo (mínimo 3 caracteres)').max(500) }).safeParse({ reason });
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    await api.post(`/sales/${id}/cancel`, parsed.data);
    refresh(id);
    return { ok: true, message: 'Venda anulada — os produtos voltaram ao stock' };
  } catch (error) {
    return toCommandError(error);
  }
}

/** Guarda o número da fatura emitida no programa certificado (vazio apaga). */
export async function setFiscalDocument(id: string, fiscalDocumentNumber: string): Promise<CommandResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: 'Pedido inválido' };
  const parsed = z.object({ fiscalDocumentNumber: z.string().trim().max(60, 'Máximo 60 caracteres') }).safeParse({ fiscalDocumentNumber });
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    await api.put(`/sales/${id}/fiscal-document`, { fiscalDocumentNumber: parsed.data.fiscalDocumentNumber || undefined });
    refresh(id);
    return { ok: true, message: parsed.data.fiscalDocumentNumber ? 'Número da fatura guardado' : 'Número da fatura removido' };
  } catch (error) {
    return toCommandError(error);
  }
}
