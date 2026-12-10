import 'server-only';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type { AlertLevel, AlertStatus, ReplenishmentListResult } from '../types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES: AlertStatus[] = ['OPEN', 'IN_PROGRESS'];
const LEVELS: AlertLevel[] = ['LOW', 'OUT'];

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.find((x) => x === value);
}

export interface AlertFilters {
  page: number;
  pageSize: number;
  search?: string;
  status?: AlertStatus;
  level?: AlertLevel;
  categoryId?: string;
  /** Filtro por ponto (sobrepõe-se ao ponto do contexto). */
  ponto?: string;
}

/** Filtros da Reposição lidos do URL com valores seguros. */
export function parseAlertFilters(params: SearchParamsRecord): AlertFilters {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  const uuid = (key: string) => {
    const v = param(params, key);
    return v && UUID.test(v) ? v : undefined;
  };
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: [10, 25, 50, 100].includes(pageSize) ? pageSize : 25,
    search: param(params, 'search')?.slice(0, 100) || undefined,
    status: pick(param(params, 'status'), STATUSES),
    level: pick(param(params, 'level'), LEVELS),
    categoryId: uuid('categoryId'),
    ponto: uuid('ponto'),
  };
}

export function alertQueryString(filters: AlertFilters, context: { businessUnitId?: string; stockPointId?: string }): string {
  const { ponto, ...rest } = filters;
  return toQueryString({
    ...rest,
    businessUnitId: ponto ? undefined : context.businessUnitId,
    stockPointId: ponto ?? context.stockPointId,
  });
}

export function getReplenishmentAlerts(filters: AlertFilters, context: { businessUnitId?: string; stockPointId?: string }): Promise<ReplenishmentListResult> {
  return api.get(`/replenishment/alerts${alertQueryString(filters, context)}`);
}
