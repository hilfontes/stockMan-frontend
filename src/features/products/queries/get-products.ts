import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import { toQueryString } from '@/lib/utils';
import type { Paginated } from '@/types/api';
import type { Product, ProductListRow, UnitOfMeasure } from '../types';

export interface ProductQuery {
  search?: string;
  categoryId?: string;
  status?: string;
  page: number;
  pageSize: number;
}

export function getProducts(query: ProductQuery): Promise<Paginated<ProductListRow>> {
  return api.get(`/products${toQueryString({ ...query })}`);
}

export const getProduct = cache((id: string): Promise<Product> => api.get(`/products/${id}`));

export const getUnitsOfMeasure = cache((): Promise<UnitOfMeasure[]> => api.get('/units-of-measure'));
