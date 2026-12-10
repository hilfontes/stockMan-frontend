import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type { ReceiptDetail, ReceiptListResult, ReceiptTab, SupplierOption } from '../types';

const TABS: ReceiptTab[] = ['ALL', 'EXPECTED', 'IN_PROGRESS', 'PENDING_APPROVAL', 'CONFIRMED', 'CANCELLED'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ReceiptFilters {
  page: number;
  pageSize: number;
  search?: string;
  tab: ReceiptTab;
  supplierId?: string;
}

export function parseReceiptFilters(params: SearchParamsRecord): ReceiptFilters {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  const supplierId = param(params, 'supplierId');
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: [10, 25, 50, 100].includes(pageSize) ? pageSize : 25,
    search: param(params, 'search')?.slice(0, 100) || undefined,
    tab: TABS.find((t) => t === param(params, 'tab')) ?? 'ALL',
    supplierId: supplierId && UUID.test(supplierId) ? supplierId : undefined,
  };
}

export function getReceipts(filters: ReceiptFilters, context: { businessUnitId?: string; stockPointId?: string }): Promise<ReceiptListResult> {
  return api.get(`/supplier-receipts${toQueryString({ ...filters, tab: filters.tab === 'ALL' ? undefined : filters.tab, ...context })}`);
}

export const getReceipt = cache((id: string): Promise<ReceiptDetail> => api.get(`/supplier-receipts/${id}`));

/** Fornecedores para os seletores (ativos, até 100). */
export const getSupplierOptions = cache(async (): Promise<SupplierOption[]> => {
  const data = await api.get<{ items: SupplierOption[] }>(`/suppliers${toQueryString({ pageSize: 100 })}`);
  return data.items;
});
