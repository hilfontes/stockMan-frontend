import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import { REASONS, TAB_ORDER } from '../labels';
import type { AdjustmentCandidate, AdjustmentDetail, AdjustmentDirection, AdjustmentListResult, AdjustmentPoint, AdjustmentReason, AdjustmentTab } from '../types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DIRECTIONS: AdjustmentDirection[] = ['OUT', 'IN'];

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.find((x) => x === value);
}

export interface AdjustmentFilters {
  page: number;
  pageSize: number;
  search?: string;
  tab: AdjustmentTab;
  pointId?: string;
  direction?: AdjustmentDirection;
  reason?: AdjustmentReason;
  from?: string;
  to?: string;
}

/** Filtros da lista de ajustes lidos do URL com valores seguros. */
export function parseAdjustmentFilters(params: SearchParamsRecord): AdjustmentFilters {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  const date = (key: string) => {
    const v = param(params, key);
    return v && DATE.test(v) ? v : undefined;
  };
  const pointId = param(params, 'pointId');
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: [10, 25, 50, 100].includes(pageSize) ? pageSize : 25,
    search: param(params, 'search')?.slice(0, 100) || undefined,
    tab: pick(param(params, 'tab'), TAB_ORDER) ?? 'ALL',
    pointId: pointId && UUID.test(pointId) ? pointId : undefined,
    direction: pick(param(params, 'direction'), DIRECTIONS),
    reason: pick(param(params, 'reason'), REASONS),
    from: date('from'),
    to: date('to'),
  };
}

export function adjustmentQueryString(filters: AdjustmentFilters, context: { businessUnitId?: string; stockPointId?: string }): string {
  return toQueryString({
    ...filters,
    tab: filters.tab === 'ALL' ? undefined : filters.tab,
    // "até" inclusivo
    to: filters.to ? `${filters.to}T23:59:59.999Z` : undefined,
    ...context,
  });
}

export function getAdjustments(filters: AdjustmentFilters, context: { businessUnitId?: string; stockPointId?: string }): Promise<AdjustmentListResult> {
  return api.get(`/adjustments${adjustmentQueryString(filters, context)}`);
}

export const getAdjustment = cache((id: string): Promise<AdjustmentDetail> => api.get(`/adjustments/${id}`));

export const getAdjustmentPoints = cache((): Promise<AdjustmentPoint[]> => api.get('/adjustments/points'));

/** Pré-preenchimento do editor (produtos ou lotes de um ponto). */
export function getAdjustmentCandidates(stockPointId: string, ids: { productIds?: string[]; lotIds?: string[] }): Promise<AdjustmentCandidate[]> {
  return api.get(
    `/adjustments/products${toQueryString({ stockPointId, productIds: ids.productIds?.join(','), lotIds: ids.lotIds?.join(',') })}`,
  );
}
