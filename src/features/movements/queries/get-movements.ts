import 'server-only';
import { api } from '@/lib/api/client';
import { toQueryString } from '@/lib/utils';
import type { MovementFilters } from '../schemas/movement-filters.schema';
import type { MovementListResult } from '../types';

export interface MovementContext {
  businessUnitId?: string;
  stockPointId?: string;
}

/** O ponto escolhido nos filtros sobrepõe-se ao contexto ativo (a API valida o acesso). */
export function movementQueryParams(filters: MovementFilters, context: MovementContext) {
  return {
    from: filters.from,
    to: filters.to,
    businessUnitId: filters.stockPointId ? undefined : context.businessUnitId,
    stockPointId: filters.stockPointId ?? context.stockPointId,
    productId: filters.productId,
    categoryId: filters.categoryId,
    type: filters.type?.join(','),
    direction: filters.direction,
    document: filters.document,
    userId: filters.userId,
    page: filters.page,
    pageSize: filters.pageSize,
  };
}

export function getMovements(filters: MovementFilters, context: MovementContext): Promise<MovementListResult> {
  return api.get<MovementListResult>(`/stock/movements${toQueryString(movementQueryParams(filters, context))}`);
}
