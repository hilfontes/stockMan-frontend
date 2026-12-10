import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type {
  RequisitionDetail,
  RequisitionKpi,
  RequisitionListResult,
  RequisitionPoints,
  RequisitionPriority,
  RequisitionProductCandidate,
  RequisitionStatus,
  RequisitionTab,
} from '../types';

const TABS: RequisitionTab[] = ['MINE', 'TO_FULFIL', 'ALL'];
const STATUSES: RequisitionStatus[] = ['DRAFT', 'SUBMITTED', 'IN_ANALYSIS', 'FULFILLED', 'PARTIALLY_FULFILLED', 'REFUSED', 'CANCELLED'];
const KPIS: RequisitionKpi[] = ['TO_FULFIL', 'AWAITING', 'DRAFTS', 'URGENT'];
const PRIORITIES: RequisitionPriority[] = ['NORMAL', 'URGENT'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.find((x) => x === value);
}

export interface RequisitionFilters {
  page: number;
  pageSize: number;
  tab: RequisitionTab;
  status?: RequisitionStatus;
  kpi?: RequisitionKpi;
  priority?: RequisitionPriority;
  requestingStockPointId?: string;
  supplyingStockPointId?: string;
  search?: string;
}

/** Filtros da lista de requisições lidos do URL com valores seguros. */
export function parseRequisitionFilters(params: SearchParamsRecord): RequisitionFilters {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  const uuid = (key: string) => {
    const v = param(params, key);
    return v && UUID.test(v) ? v : undefined;
  };
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: [10, 25, 50, 100].includes(pageSize) ? pageSize : 25,
    tab: pick(param(params, 'tab'), TABS) ?? 'ALL',
    status: pick(param(params, 'status'), STATUSES),
    kpi: pick(param(params, 'kpi'), KPIS),
    priority: pick(param(params, 'priority'), PRIORITIES),
    requestingStockPointId: uuid('requestingStockPointId'),
    supplyingStockPointId: uuid('supplyingStockPointId'),
    search: param(params, 'search')?.slice(0, 100) || undefined,
  };
}

export function requisitionQueryString(filters: RequisitionFilters, context: { businessUnitId?: string; stockPointId?: string }): string {
  return toQueryString({ ...filters, ...context });
}

export function getRequisitions(filters: RequisitionFilters, context: { businessUnitId?: string; stockPointId?: string }): Promise<RequisitionListResult> {
  return api.get(`/requisitions${requisitionQueryString(filters, context)}`);
}

export const getRequisition = cache((id: string): Promise<RequisitionDetail> => api.get(`/requisitions/${id}`));

export const getRequisitionPoints = cache((): Promise<RequisitionPoints> => api.get('/requisitions/points'));

export function getRequisitionProducts(query: { supplyingStockPointId: string; requestingStockPointId?: string; productIds: string[] }): Promise<RequisitionProductCandidate[]> {
  return api.get(
    `/requisitions/products${toQueryString({
      supplyingStockPointId: query.supplyingStockPointId,
      requestingStockPointId: query.requestingStockPointId,
      productIds: query.productIds.join(','),
    })}`,
  );
}
