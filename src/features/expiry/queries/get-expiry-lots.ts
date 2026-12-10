import 'server-only';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import { TAB_ORDER, TAB_QUERY } from '../labels';
import type { ExpiryLotsResult, ExpirySort, ExpiryTab } from '../types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SORTS: ExpirySort[] = ['expiry', 'value', 'quantity', 'product'];

export interface ExpiryFilters {
  page: number;
  pageSize: number;
  tab: ExpiryTab;
  search?: string;
  pointId?: string;
  categoryId?: string;
  onPromotion?: 'true' | 'false';
  sort: ExpirySort;
  order: 'asc' | 'desc';
}

/** Filtros de Validades lidos do URL com valores seguros. */
export function parseExpiryFilters(params: SearchParamsRecord): ExpiryFilters {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  const uuid = (key: string) => {
    const v = param(params, key);
    return v && UUID.test(v) ? v : undefined;
  };
  const promo = param(params, 'onPromotion');
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: [10, 25, 50, 100].includes(pageSize) ? pageSize : 25,
    tab: TAB_ORDER.find((t) => t === param(params, 'tab')) ?? 'EXPIRED',
    search: param(params, 'search')?.slice(0, 100) || undefined,
    pointId: uuid('pointId'),
    categoryId: uuid('categoryId'),
    onPromotion: promo === 'true' || promo === 'false' ? promo : undefined,
    sort: SORTS.find((s) => s === param(params, 'sort')) ?? 'expiry',
    order: param(params, 'order') === 'desc' ? 'desc' : 'asc',
  };
}

export function expiryQueryString(filters: ExpiryFilters, context: { businessUnitId?: string; stockPointId?: string }): string {
  const { tab, ...rest } = filters;
  return toQueryString({ ...rest, ...TAB_QUERY[tab], ...context });
}

export function getExpiryLots(filters: ExpiryFilters, context: { businessUnitId?: string; stockPointId?: string }): Promise<ExpiryLotsResult> {
  return api.get(`/expiry/lots${expiryQueryString(filters, context)}`);
}
