import 'server-only';
import { api } from '@/lib/api/client';
import { toQueryString } from '@/lib/utils';
import type { Paginated } from '@/types/api';
import type { BusinessUnit, BusinessUnitRow, StockPoint, StockPointRow, User, UserRow } from '../types';

export interface ListQuery {
  search?: string;
  status?: string;
  businessUnitId?: string;
  role?: string;
  page: number;
  pageSize: number;
}

export const getBusinessUnits = (q: ListQuery) => api.get<Paginated<BusinessUnitRow>>(`/business-units${toQueryString({ ...q })}`);
export const getBusinessUnit = (id: string) => api.get<BusinessUnit>(`/business-units/${id}`);
export const getStockPoints = (q: ListQuery) => api.get<Paginated<StockPointRow>>(`/stock-points${toQueryString({ ...q })}`);
export const getStockPoint = (id: string) => api.get<StockPoint>(`/stock-points/${id}`);
export const getUsers = (q: ListQuery) => api.get<Paginated<UserRow>>(`/users${toQueryString({ ...q })}`);
export const getUser = (id: string) => api.get<User>(`/users/${id}`);
