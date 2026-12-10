import 'server-only';
import { api } from '@/lib/api/client';
import { toQueryString } from '@/lib/utils';
import type { StockListResult } from '@/features/dashboard/types';
import type { StockFilters } from '../schemas/stock-filters.schema';
import type { ProductStockDetail } from '../types';

export interface StockContext {
  businessUnitId?: string;
  stockPointId?: string;
}

/** O ponto escolhido nos filtros sobrepõe-se ao ponto do contexto (a API valida o acesso). */
export function stockQueryParams(filters: StockFilters, context: StockContext) {
  return {
    businessUnitId: filters.stockPointId ? undefined : context.businessUnitId,
    stockPointId: filters.stockPointId ?? context.stockPointId,
    tab: filters.tab,
    search: filters.search,
    categoryId: filters.categoryId,
    tracksExpiry: filters.tracksExpiry,
    status: filters.status,
    from: filters.from,
    to: filters.to,
    minValue: filters.minValue,
    maxValue: filters.maxValue,
    sort: filters.sort,
    order: filters.order,
    page: filters.page,
    pageSize: filters.pageSize,
  };
}

export function getStock(filters: StockFilters, context: StockContext): Promise<StockListResult> {
  return api.get<StockListResult>(`/stock${toQueryString(stockQueryParams(filters, context))}`);
}

export function getProductStock(productId: string, context: StockContext): Promise<ProductStockDetail> {
  return api.get(`/stock/products/${productId}${toQueryString({ ...context })}`);
}
