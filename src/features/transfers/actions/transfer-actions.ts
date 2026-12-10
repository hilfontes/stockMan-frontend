'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { fieldErrorsFromZod } from '@/lib/action-state';
import { api, apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { toQueryString } from '@/lib/utils';
import type { ProductCandidate } from '../types';

export interface Shortfall {
  productId: string;
  requested: number;
  available: number;
  lotNumber?: string;
}

/** Resultado dos comandos de remessa chamados a partir de componentes cliente. */
export type CommandResult =
  | { ok: true; id?: string; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]>; shortfalls?: Shortfall[] };

function toCommandError(error: unknown): CommandResult {
  unstable_rethrow(error);
  if (isApiError(error)) {
    const details = error.details as { shortfalls?: Shortfall[] } | undefined;
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors, shortfalls: details?.shortfalls };
  }
  console.error('[transfers] erro inesperado', error);
  return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' };
}

function invalid(issues: { path: PropertyKey[]; message: string }[]): CommandResult {
  return { ok: false, error: issues[0]?.message ?? 'Dados inválidos', fieldErrors: fieldErrorsFromZod(issues) };
}

function refresh(id?: string) {
  revalidatePath(ROUTES.transfers);
  if (id) revalidatePath(`${ROUTES.transfers}/${id}`);
  revalidatePath(ROUTES.receiving);
  revalidatePath(ROUTES.dashboard);
}

const uuid = z.uuid('Identificador inválido');
const qty = z.number('Quantidade inválida').min(0, 'A quantidade não pode ser negativa').max(1e9);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const optionalDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida').optional();

// ─── UC-T02 — Criar / editar ────────────────────────────────────────────────

const saveSchema = z
  .object({
    id: uuid.optional(),
    originStockPointId: uuid,
    destinationStockPointId: uuid,
    priority: z.enum(['NORMAL', 'URGENT']),
    expectedShipDate: optionalDate,
    expectedArrivalDate: optionalDate,
    notes: optionalText(1000),
    submit: z.boolean(),
    lines: z
      .array(
        z.object({
          productId: uuid,
          quantity: qty.min(0.001, 'Indique uma quantidade maior que zero'),
          lotNumber: optionalText(60),
          notes: optionalText(250),
        }),
      )
      .min(1, 'Adicione pelo menos um produto')
      .max(500),
  })
  .refine((v) => v.originStockPointId !== v.destinationStockPointId, {
    message: 'A origem e o destino têm de ser diferentes',
    path: ['destinationStockPointId'],
  });

export type SaveTransferInput = z.input<typeof saveSchema>;

export async function saveTransfer(input: SaveTransferInput): Promise<CommandResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...body } = parsed.data;
  try {
    const result = id
      ? await api.put<{ id: string; status: string }>(`/transfers/${id}`, body)
      : await api.post<{ id: string; status: string }>('/transfers', body);
    refresh(result.id);
    return {
      ok: true,
      id: result.id,
      message: body.submit ? (result.status === 'APPROVED' ? 'Remessa submetida e aprovada automaticamente' : 'Remessa submetida') : 'Rascunho guardado',
    };
  } catch (error) {
    return toCommandError(error);
  }
}

/** UC-T02 3 — pesquisa de produtos com stock na origem e no destino. */
export async function searchTransferProducts(query: {
  originStockPointId: string;
  destinationStockPointId?: string;
  search?: string;
  productIds?: string[];
}): Promise<ProductCandidate[]> {
  const parsed = z
    .object({
      originStockPointId: uuid,
      destinationStockPointId: uuid.optional(),
      search: z.string().trim().max(100).optional(),
      productIds: z.array(uuid).max(200).optional(),
    })
    .safeParse(query);
  if (!parsed.success) return [];
  const { productIds, ...rest } = parsed.data;
  try {
    return await api.get<ProductCandidate[]>(`/transfers/products${toQueryString({ ...rest, productIds: productIds?.join(',') })}`);
  } catch (error) {
    unstable_rethrow(error);
    return [];
  }
}

// ─── Comandos do fluxo (UC-T03 a UC-T07) ────────────────────────────────────

const reasonSchema = z.object({ reason: z.string().trim().min(3, 'Indique o motivo (mínimo 3 caracteres)').max(500) });

const approveSchema = z.object({
  lines: z.array(z.object({ lineId: uuid, approvedQty: qty, note: optionalText(250) })).optional(),
  comment: optionalText(500),
});

const shipSchema = z.object({
  lines: z.array(
    z.object({
      lineId: uuid,
      shippedQty: qty,
      reason: optionalText(250),
      lots: z.array(z.object({ lotNumber: z.string().max(60), quantity: qty })).optional(),
    }),
  ),
  remainder: z.enum(['CANCEL', 'NEW_TRANSFER']),
  volumes: z.number().int().min(1).max(100000).optional(),
  transportMode: z.enum(['OWN_VEHICLE', 'CARRIER', 'HAND_DELIVERY']).optional(),
  carrierName: optionalText(120),
  vehiclePlate: optionalText(20),
  driverName: optionalText(120),
});

const receiveSchema = z.object({
  confirm: z.boolean(),
  receivedVolumes: z.number().int().min(0).max(100000).optional(),
  lines: z.array(
    z.object({ lineId: uuid, lotNumber: optionalText(60), receivedQty: qty, damagedQty: qty.optional(), notes: optionalText(250) }),
  ),
  unexpected: z
    .array(
      z.object({
        productId: uuid,
        receivedQty: qty,
        damagedQty: qty.optional(),
        lotNumber: optionalText(60),
        expiryDate: optionalDate,
        notes: optionalText(250),
      }),
    )
    .max(100)
    .optional(),
});

const resolveSchema = z.object({
  discrepancyId: uuid,
  resolution: z.enum([
    'FOUND_AT_ORIGIN',
    'COMPLEMENTARY_SHIPMENT',
    'TRANSIT_LOSS',
    'ORIGIN_ERROR_CONFIRMED',
    'RETURN_TO_ORIGIN',
    'ACCEPT_AS_ENTRY',
    'WRITE_OFF',
    'ACCEPT_DAMAGED',
  ]),
  comment: z.string().trim().min(3, 'Descreva a decisão (mínimo 3 caracteres)').max(500),
  responsible: z.enum(['ORIGIN', 'CARRIER', 'DESTINATION']).optional(),
});

const disputeSchema = reasonSchema.extend({ discrepancyId: uuid });

export type ShipInput = z.input<typeof shipSchema>;
export type ReceiveInput = z.input<typeof receiveSchema>;
export type ApproveInput = z.input<typeof approveSchema>;

type SimpleCommand = 'submit' | 'withdraw' | 'accept' | 'duplicate' | 'delete' | 'guide-prints';
type ReasonCommand = 'reject' | 'decline' | 'cancel' | 'refuse';

const SIMPLE_MESSAGES: Record<SimpleCommand, string> = {
  submit: 'Remessa submetida',
  withdraw: 'Submissão retirada — a remessa voltou a rascunho',
  accept: 'Remessa aceite pelo destino',
  duplicate: 'Remessa duplicada como novo rascunho',
  delete: 'Rascunho eliminado',
  'guide-prints': 'Impressão registada',
};

const REASON_MESSAGES: Record<ReasonCommand, string> = {
  reject: 'Remessa rejeitada',
  decline: 'Pedido recusado pelo destino',
  cancel: 'Remessa cancelada',
  refuse: 'Receção recusada — foi criada uma remessa de devolução',
};

/** Ações sem dados (submeter, retirar, aceitar, duplicar, eliminar, registar impressão). */
export async function runTransferCommand(id: string, command: SimpleCommand): Promise<CommandResult> {
  if (!uuid.safeParse(id).success || !(command in SIMPLE_MESSAGES)) return { ok: false, error: 'Pedido inválido' };
  try {
    let newId: string | undefined;
    let message = SIMPLE_MESSAGES[command];
    if (command === 'delete') {
      await apiRequest<void>(`/transfers/${id}`, { method: 'DELETE' });
    } else {
      const result = await api.post<{ id?: string; status?: string }>(`/transfers/${id}/${command}`);
      if (command === 'duplicate') newId = result.id;
      if (command === 'submit' && result.status === 'APPROVED') message = 'Remessa submetida e aprovada automaticamente';
    }
    refresh(id);
    return { ok: true, id: newId, message };
  } catch (error) {
    return toCommandError(error);
  }
}

/** Ações com motivo obrigatório (rejeitar, recusar pedido, cancelar, recusar receção). */
export async function runTransferReasonCommand(id: string, command: ReasonCommand, reason: string): Promise<CommandResult> {
  if (!uuid.safeParse(id).success || !(command in REASON_MESSAGES)) return { ok: false, error: 'Pedido inválido' };
  const parsed = reasonSchema.safeParse({ reason });
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    const result = await api.post<{ status?: string; returnTransferId?: string }>(`/transfers/${id}/${command}`, parsed.data);
    refresh(id);
    return { ok: true, id: result.returnTransferId, message: REASON_MESSAGES[command] };
  } catch (error) {
    return toCommandError(error);
  }
}

/** UC-T03 — aprovar (com quantidades ajustadas por linha). */
export async function approveTransfer(id: string, input: ApproveInput): Promise<CommandResult> {
  const parsed = approveSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !parsed.success) return invalid(parsed.error?.issues ?? []);
  try {
    const result = await api.post<{ status: string }>(`/transfers/${id}/approve`, parsed.data);
    refresh(id);
    return {
      ok: true,
      message: result.status === 'AWAITING_DESTINATION' ? 'Aprovada pela origem — aguarda aceitação do destino' : 'Remessa aprovada e stock reservado',
    };
  } catch (error) {
    return toCommandError(error);
  }
}

/** UC-T03 A4 — aprovação em massa. */
export async function bulkApproveTransfers(ids: string[]): Promise<CommandResult> {
  const parsed = z.array(uuid).min(1).max(100).safeParse(ids);
  if (!parsed.success) return { ok: false, error: 'Selecione as remessas a aprovar' };
  try {
    const result = await api.post<{ approved: string[]; failed: { id: string; reason: string }[] }>('/transfers/bulk-approve', { ids: parsed.data });
    refresh();
    const failed = result.failed.length ? ` · ${result.failed.length} não aprovada(s): ${result.failed.map((f) => f.reason).join('; ')}` : '';
    if (!result.approved.length) return { ok: false, error: `Nenhuma remessa aprovada${failed}` };
    return { ok: true, message: `${result.approved.length} remessa(s) aprovada(s)${failed}` };
  } catch (error) {
    return toCommandError(error);
  }
}

/** UC-T04 — expedir. */
export async function shipTransfer(id: string, input: ShipInput): Promise<CommandResult> {
  const parsed = shipSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !parsed.success) return invalid(parsed.error?.issues ?? []);
  try {
    const result = await api.post<{ remainderTransferId: string | null }>(`/transfers/${id}/ship`, parsed.data);
    refresh(id);
    return {
      ok: true,
      id: result.remainderTransferId ?? undefined,
      message: result.remainderTransferId ? 'Remessa expedida — o saldo seguirá numa nova remessa' : 'Remessa expedida — stock em trânsito',
    };
  } catch (error) {
    return toCommandError(error);
  }
}

/** UC-T05 — guardar conferência ou confirmar receção. */
export async function receiveTransfer(id: string, input: ReceiveInput): Promise<CommandResult> {
  const parsed = receiveSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !parsed.success) return invalid(parsed.error?.issues ?? []);
  try {
    const result = await api.post<{ status: string }>(`/transfers/${id}/receive`, parsed.data);
    refresh(id);
    const message = !parsed.data.confirm
      ? 'Conferência guardada — pode continuar mais tarde'
      : result.status === 'RECEIVED_WITH_DISCREPANCIES'
        ? 'Receção confirmada com divergências por tratar'
        : 'Receção confirmada — stock atualizado';
    return { ok: true, message };
  } catch (error) {
    return toCommandError(error);
  }
}

/** UC-T06 — tratar divergência. */
export async function resolveDiscrepancy(id: string, input: z.input<typeof resolveSchema>): Promise<CommandResult> {
  const parsed = resolveSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !parsed.success) return invalid(parsed.error?.issues ?? []);
  const { discrepancyId, ...body } = parsed.data;
  try {
    await api.post(`/transfers/${id}/discrepancies/${discrepancyId}/resolve`, body);
    refresh(id);
    return { ok: true, message: 'Divergência tratada' };
  } catch (error) {
    return toCommandError(error);
  }
}

/** UC-T06 A2 — contestar divergência (segue para arbitragem). */
export async function disputeDiscrepancy(id: string, input: z.input<typeof disputeSchema>): Promise<CommandResult> {
  const parsed = disputeSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !parsed.success) return invalid(parsed.error?.issues ?? []);
  try {
    await api.post(`/transfers/${id}/discrepancies/${parsed.data.discrepancyId}/dispute`, { reason: parsed.data.reason });
    refresh(id);
    return { ok: true, message: 'Divergência contestada — segue para arbitragem' };
  } catch (error) {
    return toCommandError(error);
  }
}

export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  unitCode: string;
  tracksExpiry: boolean;
  costPrice: number;
}

/** Pesquisa no catálogo ativo (produtos não previstos na receção e receções de fornecedor). */
export async function searchCatalogProducts(search: string): Promise<CatalogProduct[]> {
  const term = z.string().trim().min(2).max(100).safeParse(search);
  if (!term.success) return [];
  try {
    const data = await api.get<{ items: CatalogProduct[] }>(`/products${toQueryString({ search: term.data, status: 'ACTIVE', pageSize: 10 })}`);
    return data.items.map(({ id, sku, name, unitCode, tracksExpiry, costPrice }) => ({ id, sku, name, unitCode, tracksExpiry, costPrice }));
  } catch (error) {
    unstable_rethrow(error);
    return [];
  }
}
