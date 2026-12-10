'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { fieldErrorsFromZod } from '@/lib/action-state';
import { api, apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { toQueryString } from '@/lib/utils';
import type { AdjustmentCandidate, Shortfall } from '../types';

/** Resultado dos comandos de ajuste chamados a partir de componentes cliente. */
export type CommandResult =
  | { ok: true; id?: string; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]>; shortfalls?: Shortfall[] };

function toCommandError(error: unknown): CommandResult {
  unstable_rethrow(error);
  if (isApiError(error)) {
    const details = error.details as { shortfalls?: Shortfall[] } | undefined;
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors, shortfalls: details?.shortfalls };
  }
  console.error('[adjustments] erro inesperado', error);
  return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' };
}

function invalid(issues: { path: PropertyKey[]; message: string }[]): CommandResult {
  return { ok: false, error: issues[0]?.message ?? 'Dados inválidos', fieldErrors: fieldErrorsFromZod(issues) };
}

function refresh(id?: string) {
  revalidatePath(ROUTES.adjustments);
  if (id) revalidatePath(`${ROUTES.adjustments}/${id}`);
  revalidatePath(ROUTES.expiry);
  revalidatePath(ROUTES.stock);
  revalidatePath(ROUTES.dashboard);
}

const uuid = z.uuid('Identificador inválido');
const optionalText = (max: number) => z.string().trim().max(max).optional();
const REASONS = ['BREAKAGE', 'THEFT', 'EXPIRED', 'INTERNAL_CONSUMPTION', 'GIFT_SAMPLE', 'ERROR_CORRECTION', 'OTHER'] as const;

// ─── UC-S09 1–5 — Criar / editar / submeter ─────────────────────────────────

const saveSchema = z
  .object({
    id: uuid.optional(),
    stockPointId: uuid,
    direction: z.enum(['OUT', 'IN']),
    reason: z.enum(REASONS, 'Escolha o motivo'),
    reasonDescription: optionalText(250),
    notes: optionalText(1000),
    submit: z.boolean(),
    lines: z
      .array(
        z.object({
          productId: uuid,
          quantity: z.number('Quantidade inválida').min(0.001, 'Indique uma quantidade maior que zero').max(1e9),
          lotNumber: optionalText(60),
          expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data de validade inválida').optional(),
          notes: optionalText(250),
        }),
      )
      .min(1, 'Adicione pelo menos um produto')
      .max(500),
  })
  .refine((v) => v.reason !== 'OTHER' || !!v.reasonDescription, { message: 'Descreva o motivo quando escolhe "Outro"', path: ['reasonDescription'] });

export type SaveAdjustmentInput = z.input<typeof saveSchema>;

export async function saveAdjustment(input: SaveAdjustmentInput): Promise<CommandResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...body } = parsed.data;
  try {
    const result = id
      ? await api.put<{ id: string; status: string }>(`/adjustments/${id}`, body)
      : await api.post<{ id: string; status: string }>('/adjustments', body);
    refresh(result.id);
    return {
      ok: true,
      id: result.id,
      message: !body.submit
        ? 'Rascunho guardado'
        : result.status === 'APPROVED'
          ? 'Ajuste submetido e aprovado automaticamente — stock atualizado'
          : 'Ajuste submetido — aguarda aprovação',
    };
  } catch (error) {
    return toCommandError(error);
  }
}

/** UC-S09 3–4 — pesquisa de produtos com stock disponível e lotes no ponto. */
export async function searchAdjustmentProducts(query: { stockPointId: string; search?: string; productIds?: string[] }): Promise<AdjustmentCandidate[]> {
  const parsed = z
    .object({ stockPointId: uuid, search: z.string().trim().max(100).optional(), productIds: z.array(uuid).max(200).optional() })
    .safeParse(query);
  if (!parsed.success) return [];
  const { productIds, ...rest } = parsed.data;
  try {
    return await api.get<AdjustmentCandidate[]>(`/adjustments/products${toQueryString({ ...rest, productIds: productIds?.join(',') })}`);
  } catch (error) {
    unstable_rethrow(error);
    return [];
  }
}

// ─── Fluxo (UC-S09 5–7, A1) ─────────────────────────────────────────────────

const reasonSchema = z.object({ reason: z.string().trim().min(3, 'Indique o motivo (mínimo 3 caracteres)').max(500) });

type SimpleCommand = 'submit' | 'approve' | 'delete';
type ReasonCommand = 'reject' | 'cancel';

const REASON_MESSAGES: Record<ReasonCommand, string> = {
  reject: 'Ajuste rejeitado — nenhum movimento foi gerado',
  cancel: 'Ajuste cancelado',
};

/** Ações sem dados (submeter, aprovar, eliminar rascunho). */
export async function runAdjustmentCommand(id: string, command: SimpleCommand): Promise<CommandResult> {
  if (!uuid.safeParse(id).success || !['submit', 'approve', 'delete'].includes(command)) return { ok: false, error: 'Pedido inválido' };
  try {
    let message: string;
    if (command === 'delete') {
      await apiRequest<void>(`/adjustments/${id}`, { method: 'DELETE' });
      message = 'Rascunho eliminado';
    } else if (command === 'submit') {
      const result = await api.post<{ status: string; number: string }>(`/adjustments/${id}/submit`);
      message =
        result.status === 'APPROVED'
          ? `Ajuste ${result.number} aprovado automaticamente — stock atualizado`
          : `Ajuste ${result.number} submetido — aguarda aprovação`;
    } else {
      await api.post(`/adjustments/${id}/approve`);
      message = 'Ajuste aprovado — stock atualizado';
    }
    refresh(id);
    return { ok: true, message };
  } catch (error) {
    return toCommandError(error);
  }
}

/** Ações com motivo obrigatório (rejeitar, cancelar). */
export async function runAdjustmentReasonCommand(id: string, command: ReasonCommand, reason: string): Promise<CommandResult> {
  if (!uuid.safeParse(id).success || !(command in REASON_MESSAGES)) return { ok: false, error: 'Pedido inválido' };
  const parsed = reasonSchema.safeParse({ reason });
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    await api.post(`/adjustments/${id}/${command}`, parsed.data);
    refresh(id);
    return { ok: true, message: REASON_MESSAGES[command] };
  } catch (error) {
    return toCommandError(error);
  }
}
