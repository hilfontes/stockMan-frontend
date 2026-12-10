import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { api } from '@/lib/api/client';
import { toQueryString } from '@/lib/utils';
import type { DashboardResult, NavBadges } from '../types';

export interface StockQuery {
  businessUnitId?: string;
  stockPointId?: string;
  tab?: string;
  search?: string;
  categoryId?: string;
  supplierId?: string;
  tracksExpiry?: string;
  status?: string;
  from?: string;
  to?: string;
  minValue?: number;
  maxValue?: number;
  sort?: string;
  order?: string;
  page?: number;
  pageSize?: number;
}

export function getDashboard(query: StockQuery): Promise<DashboardResult> {
  return api.get<DashboardResult>(`/stock/dashboard${toQueryString({ ...query })}`);
}

/** Contadores do menu (00-visao-geral 4.2). Falhas não bloqueiam a navegação. */
export async function getNavBadges(context: { businessUnitId?: string; stockPointId?: string }): Promise<NavBadges> {
  // UC-T09 — requisições a atender (falha isolada não afeta os restantes contadores)
  const requisitions = api.get<{ toFulfil: number }>(`/requisitions/counts${toQueryString({ ...context })}`).then(
    (r) => r.toFulfil,
    (error: unknown) => {
      unstable_rethrow(error);
      console.error('[nav-badges] requisições', error);
      return 0;
    },
  );
  try {
    const [data, toFulfil] = await Promise.all([getDashboard({ ...context, page: 1, pageSize: 1 }), requisitions]);
    return {
      replenishment: data.kpis.low + data.kpis.out,
      transfers: data.pendingTransfers.toApprove + data.pendingTransfers.toReceive,
      requisitions: toFulfil,
      expiry: data.kpis.expiringLots,
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error('[nav-badges]', error);
    return { replenishment: 0, transfers: 0, requisitions: await requisitions, expiry: 0 };
  }
}
