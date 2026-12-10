'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { api, apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import type { ReportFilters, ReportFormat, ReportFrequency, ReportRunResponse } from '../types';

export type ReportCommandResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

function toError(error: unknown): { ok: false; error: string } {
  unstable_rethrow(error);
  if (isApiError(error)) {
    const fields = error.fieldErrors ? Object.values(error.fieldErrors).flat()[0] : undefined;
    return { ok: false, error: fields ?? error.message };
  }
  console.error('[reports] erro inesperado', error);
  return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' };
}

const keySchema = z.string().regex(/^[a-z0-9-]{2,80}$/, 'Relatório inválido');
const uuid = z.uuid('Identificador inválido');
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const filtersSchema = z
  .object({
    businessUnitIds: z.array(uuid).max(500).optional(),
    stockPointIds: z.array(uuid).max(500).optional(),
    from: day.optional(),
    to: day.optional(),
    date: day.optional(),
    periodDays: z.number().int().min(1).max(1098).optional(),
    categoryIds: z.array(uuid).max(500).optional(),
    productIds: z.array(uuid).max(500).optional(),
    supplierIds: z.array(uuid).max(500).optional(),
    groupBy: z.string().max(40).optional(),
    params: z.record(z.string(), z.union([z.number(), z.boolean(), z.string().max(80)])).optional(),
  })
  .strip();

function parseFilters(filters: ReportFilters): ReportFilters {
  const parsed = filtersSchema.safeParse(filters);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Filtros inválidos');
  return parsed.data;
}

/** UC-S12 4 — Gerar o relatório com os filtros escolhidos. */
export async function runReport(key: string, filters: ReportFilters): Promise<ReportCommandResult<ReportRunResponse>> {
  try {
    const data = await api.post<ReportRunResponse>(`/reports/${keySchema.parse(key)}/run`, parseFilters(filters));
    return { ok: true, data };
  } catch (error) {
    if (error instanceof Error && !isApiError(error) && !('digest' in error)) return { ok: false, error: error.message };
    return toError(error);
  }
}

export async function setReportFavorite(key: string, favorite: boolean): Promise<ReportCommandResult> {
  try {
    await apiRequest(`/reports/${keySchema.parse(key)}/favorite`, { method: favorite ? 'PUT' : 'DELETE' });
    revalidatePath(ROUTES.reports);
    return { ok: true };
  } catch (error) {
    return toError(error);
  }
}

const viewSchema = z.object({
  reportKey: keySchema,
  name: z.string().trim().min(2, 'Indique um nome com pelo menos 2 caracteres').max(80),
  shared: z.boolean(),
});

/** UC-S12 A2 — Guardar filtros como vista (nova ou a substituir uma vista própria). */
export async function saveReportView(input: { id?: string; reportKey: string; name: string; shared: boolean; filters: ReportFilters }): Promise<ReportCommandResult<{ id: string }>> {
  const parsed = viewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  try {
    const body = { ...parsed.data, filters: parseFilters(input.filters) };
    const data = input.id
      ? await api.put<{ id: string }>(`/reports/views/${uuid.parse(input.id)}`, body)
      : await api.post<{ id: string }>('/reports/views', body);
    revalidatePath(ROUTES.reports);
    revalidatePath(`${ROUTES.reports}/${parsed.data.reportKey}`);
    return { ok: true, data, message: 'Vista guardada' };
  } catch (error) {
    return toError(error);
  }
}

export async function deleteReportView(id: string): Promise<ReportCommandResult> {
  try {
    await apiRequest(`/reports/views/${uuid.parse(id)}`, { method: 'DELETE' });
    revalidatePath(ROUTES.reports, 'layout');
    return { ok: true, message: 'Vista eliminada' };
  } catch (error) {
    return toError(error);
  }
}

const scheduleSchema = z
  .object({
    reportKey: keySchema,
    name: z.string().trim().min(2, 'Indique um nome com pelo menos 2 caracteres').max(120),
    format: z.enum(['PDF', 'XLSX', 'CSV']),
    frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']),
    dayOfWeek: z.number().int().min(1).max(7).optional(),
    dayOfMonth: z.number().int().min(1).max(28).optional(),
    hour: z.number().int().min(0).max(23),
    recipientIds: z.array(uuid).min(1, 'Escolha pelo menos um destinatário').max(50),
  })
  .refine((s) => s.frequency !== 'WEEKLY' || s.dayOfWeek, { message: 'Escolha o dia da semana' })
  .refine((s) => s.frequency !== 'MONTHLY' || s.dayOfMonth, { message: 'Escolha o dia do mês' });

export interface ScheduleInput {
  reportKey: string;
  name: string;
  format: ReportFormat;
  frequency: ReportFrequency;
  dayOfWeek?: number;
  dayOfMonth?: number;
  hour: number;
  recipientIds: string[];
  filters: ReportFilters;
}

/** UC-S12 A1 — Agendar envio periódico por email. */
export async function createReportSchedule(input: ScheduleInput): Promise<ReportCommandResult<{ id: string; nextRunAt: string | null }>> {
  const parsed = scheduleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  try {
    const data = await api.post<{ id: string; nextRunAt: string | null }>('/reports/schedules', { ...parsed.data, filters: parseFilters(input.filters) });
    revalidatePath(`${ROUTES.reports}/agendamentos`);
    return { ok: true, data, message: 'Agendamento criado' };
  } catch (error) {
    return toError(error);
  }
}

export async function setReportScheduleActive(id: string, active: boolean): Promise<ReportCommandResult> {
  try {
    await api.patch(`/reports/schedules/${uuid.parse(id)}/status`, { active });
    revalidatePath(`${ROUTES.reports}/agendamentos`);
    return { ok: true, message: active ? 'Agendamento ativado' : 'Agendamento desativado' };
  } catch (error) {
    return toError(error);
  }
}

export async function deleteReportSchedule(id: string): Promise<ReportCommandResult> {
  try {
    await apiRequest(`/reports/schedules/${uuid.parse(id)}`, { method: 'DELETE' });
    revalidatePath(`${ROUTES.reports}/agendamentos`);
    return { ok: true, message: 'Agendamento eliminado' };
  } catch (error) {
    return toError(error);
  }
}

export async function runReportScheduleNow(id: string): Promise<ReportCommandResult> {
  try {
    const r = await api.post<{ status: string; rows: number; recipients: number; error?: string }>(`/reports/schedules/${uuid.parse(id)}/run`);
    revalidatePath(`${ROUTES.reports}/agendamentos`);
    return r.status === 'SUCCESS'
      ? { ok: true, message: `Relatório enviado a ${r.recipients} destinatário(s) (${r.rows} linhas)` }
      : { ok: false, error: r.error ?? 'Falha ao gerar o relatório' };
  } catch (error) {
    return toError(error);
  }
}
