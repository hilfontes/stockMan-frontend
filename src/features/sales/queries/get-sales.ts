import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import { PAYMENT_METHODS } from '../labels';
import type { PaymentMethod, SaleDetail, SaleListResult, SalePoint, SaleStatus } from '../types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES: SaleStatus[] = ['ISSUED', 'CANCELLED'];

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.find((x) => x === value);
}

export interface SaleFilters {
  page: number;
  pageSize: number;
  search?: string;
  pointId?: string;
  saleStatus?: SaleStatus;
  paymentMethod?: PaymentMethod;
  from?: string;
  to?: string;
}

/** Filtros da lista de vendas lidos do URL com valores seguros. */
export function parseSaleFilters(params: SearchParamsRecord): SaleFilters {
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
    pointId: pointId && UUID.test(pointId) ? pointId : undefined,
    saleStatus: pick(param(params, 'estado'), STATUSES),
    paymentMethod: pick(param(params, 'pagamento'), PAYMENT_METHODS),
    from: date('from'),
    to: date('to'),
  };
}

export function getSales(filters: SaleFilters, context: { businessUnitId?: string; stockPointId?: string }): Promise<SaleListResult> {
  return api.get(
    `/sales${toQueryString({
      ...filters,
      // "até" inclusivo
      to: filters.to ? `${filters.to}T23:59:59.999Z` : undefined,
      ...context,
    })}`,
  );
}

export const getSale = cache((id: string): Promise<SaleDetail> => api.get(`/sales/${id}`));

export const getSalePoints = cache((): Promise<SalePoint[]> => api.get('/sales/points'));
