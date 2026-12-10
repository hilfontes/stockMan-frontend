import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import { toQueryString } from '@/lib/utils';
import type { Paginated } from '@/types/api';
import type { Supplier, SupplierListRow } from '../types';

export interface SupplierQuery {
  search?: string;
  status?: string;
  page: number;
  pageSize: number;
}

export function getSuppliers(query: SupplierQuery): Promise<Paginated<SupplierListRow>> {
  return api.get(`/suppliers${toQueryString({ ...query })}`);
}

export const getSupplier = cache((id: string): Promise<Supplier> => api.get(`/suppliers/${id}`));
