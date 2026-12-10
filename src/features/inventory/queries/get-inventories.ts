import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import { TAB_ORDER } from '../labels';
import type { InventoryDetail, InventoryListResult, InventoryProductOption, InventoryTab, InventoryType } from '../types';

const TYPES: InventoryType[] = ['TOTAL', 'CATEGORY', 'LIST', 'CYCLIC'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.find((x) => x === value);
}

export interface InventoryFilters {
  page: number;
  pageSize: number;
  search?: string;
  tab: InventoryTab;
  type?: InventoryType;
  stockPointId?: string;
  from?: string;
  to?: string;
}

/** Filtros da lista de inventários lidos do URL com valores seguros. */
export function parseInventoryFilters(params: SearchParamsRecord): InventoryFilters {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  const point = param(params, 'ponto');
  const date = (key: string) => {
    const v = param(params, key);
    return v && DATE.test(v) ? v : undefined;
  };
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: [10, 25, 50, 100].includes(pageSize) ? pageSize : 25,
    search: param(params, 'search')?.slice(0, 100) || undefined,
    tab: pick(param(params, 'tab'), TAB_ORDER) ?? 'ALL',
    type: pick(param(params, 'type'), TYPES),
    stockPointId: point && UUID.test(point) ? point : undefined,
    from: date('from'),
    to: date('to'),
  };
}

/** O filtro de ponto da lista prevalece sobre o ponto do contexto ativo. */
export function getInventories(filters: InventoryFilters, context: { businessUnitId?: string; stockPointId?: string }): Promise<InventoryListResult> {
  const { tab, stockPointId, ...rest } = filters;
  return api.get(
    `/inventories${toQueryString({
      ...rest,
      tab: tab === 'ALL' ? undefined : tab,
      businessUnitId: context.businessUnitId,
      stockPointId: stockPointId ?? context.stockPointId,
    })}`,
  );
}

export const getInventory = cache((id: string): Promise<InventoryDetail> => api.get(`/inventories/${id}`));

export function getInventoryProducts(ids: string[]): Promise<InventoryProductOption[]> {
  const valid = ids.filter((id) => UUID.test(id)).slice(0, 500);
  if (!valid.length) return Promise.resolve([]);
  return api.get(`/inventories/products?ids=${valid.join(',')}`);
}
