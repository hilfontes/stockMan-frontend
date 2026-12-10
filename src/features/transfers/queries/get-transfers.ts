import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type { TransferDetail, TransferDirection, TransferKpi, TransferListResult, TransferPoints, TransferTab, TransferType } from '../types';

const TABS: TransferTab[] = ['ALL', 'DRAFT', 'SUBMITTED', 'APPROVED', 'SHIPPED', 'RECEIVED', 'DISCREPANCIES', 'CLOSED', 'CANCELLED'];
const KPIS: TransferKpi[] = ['TO_APPROVE', 'TO_SHIP', 'IN_TRANSIT', 'OVERDUE', 'TO_RECEIVE', 'DISCREPANCIES'];
const DIRECTIONS: TransferDirection[] = ['ALL', 'SENT', 'RECEIVED'];
const TYPES: TransferType[] = ['INTERNAL', 'INTER_UNIT', 'REPLENISHMENT', 'REQUISITION_FULFILMENT', 'RETURN'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.find((x) => x === value);
}

export interface TransferFilters {
  page: number;
  pageSize: number;
  search?: string;
  tab: TransferTab;
  kpi?: TransferKpi;
  direction: TransferDirection;
  from?: string;
  to?: string;
  originStockPointId?: string;
  destinationStockPointId?: string;
  type?: TransferType;
}

/** Filtros da lista de remessas lidos do URL com valores seguros. */
export function parseTransferFilters(params: SearchParamsRecord): TransferFilters {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  const uuid = (key: string) => {
    const v = param(params, key);
    return v && UUID.test(v) ? v : undefined;
  };
  const date = (key: string) => {
    const v = param(params, key);
    return v && DATE.test(v) ? v : undefined;
  };
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: [10, 25, 50, 100].includes(pageSize) ? pageSize : 25,
    search: param(params, 'search')?.slice(0, 100) || undefined,
    tab: pick(param(params, 'tab'), TABS) ?? 'ALL',
    kpi: pick(param(params, 'kpi'), KPIS),
    direction: pick(param(params, 'direction'), DIRECTIONS) ?? 'ALL',
    from: date('from'),
    to: date('to'),
    originStockPointId: uuid('originStockPointId'),
    destinationStockPointId: uuid('destinationStockPointId'),
    type: pick(param(params, 'type'), TYPES),
  };
}

export function transferQueryString(filters: TransferFilters, context: { businessUnitId?: string; stockPointId?: string }): string {
  return toQueryString({
    ...filters,
    tab: filters.tab === 'ALL' ? undefined : filters.tab,
    direction: filters.direction === 'ALL' ? undefined : filters.direction,
    // "até" inclusivo
    to: filters.to ? `${filters.to}T23:59:59.999Z` : undefined,
    ...context,
  });
}

export function getTransfers(filters: TransferFilters, context: { businessUnitId?: string; stockPointId?: string }): Promise<TransferListResult> {
  return api.get(`/transfers${transferQueryString(filters, context)}`);
}

export const getTransfer = cache((id: string): Promise<TransferDetail> => api.get(`/transfers/${id}`));

export const getTransferPoints = cache((): Promise<TransferPoints> => api.get('/transfers/points'));
