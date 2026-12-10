import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type {
  ReceiptReturnSource,
  ReturnStockResult,
  SupplierReturnDetail,
  SupplierReturnListResult,
  SupplierReturnReason,
  SupplierReturnTab,
  TransferReturnSource,
} from '../types';

const TABS: SupplierReturnTab[] = ['ALL', 'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SHIPPED', 'CANCELLED'];
const REASONS: SupplierReturnReason[] = ['DEFECT', 'EXPIRY', 'EXCESS', 'SUPPLY_ERROR', 'OTHER'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isUuid(value: string | undefined): value is string {
  return !!value && UUID.test(value);
}

export interface SupplierReturnFilters {
  page: number;
  pageSize: number;
  search?: string;
  tab: SupplierReturnTab;
  supplierId?: string;
  pointId?: string;
  reason?: SupplierReturnReason;
  from?: string;
  to?: string;
}

/** Filtros da lista de devoluções a fornecedor lidos do URL com valores seguros. */
export function parseSupplierReturnFilters(params: SearchParamsRecord): SupplierReturnFilters {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  const uuid = (key: string) => {
    const v = param(params, key);
    return isUuid(v) ? v : undefined;
  };
  const date = (key: string) => {
    const v = param(params, key);
    return v && DATE.test(v) ? v : undefined;
  };
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: [10, 25, 50, 100].includes(pageSize) ? pageSize : 25,
    search: param(params, 'search')?.slice(0, 100) || undefined,
    tab: TABS.find((t) => t === param(params, 'tab')) ?? 'ALL',
    supplierId: uuid('supplierId'),
    pointId: uuid('pointId'),
    reason: REASONS.find((r) => r === param(params, 'reason')),
    from: date('from'),
    to: date('to'),
  };
}

export function supplierReturnQueryString(filters: SupplierReturnFilters, context: { businessUnitId?: string; stockPointId?: string }): string {
  return toQueryString({ ...filters, tab: filters.tab === 'ALL' ? undefined : filters.tab, ...context });
}

export function getSupplierReturns(filters: SupplierReturnFilters, context: { businessUnitId?: string; stockPointId?: string }): Promise<SupplierReturnListResult> {
  return api.get(`/returns${supplierReturnQueryString(filters, context)}`);
}

export const getSupplierReturn = cache((id: string): Promise<SupplierReturnDetail> => api.get(`/returns/${id}`));

export function getReceiptReturnSource(receiptId: string, excludeReturnId?: string): Promise<ReceiptReturnSource> {
  return api.get(`/returns/receipts/${receiptId}${toQueryString({ excludeReturnId })}`);
}

export function getReturnStock(stockPointId: string, productIds: string[]): Promise<ReturnStockResult> {
  return api.get(`/returns/stock${toQueryString({ stockPointId, productIds: productIds.join(',') })}`);
}

export function getTransferReturnSource(transferId: string): Promise<TransferReturnSource> {
  return api.get(`/returns/transfer-returns/source/${transferId}`);
}
