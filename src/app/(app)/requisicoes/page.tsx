import { Download, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { RequisitionFilters } from '@/features/requisitions/components/RequisitionFilters';
import { RequisitionKpis } from '@/features/requisitions/components/RequisitionKpis';
import { RequisitionTable } from '@/features/requisitions/components/RequisitionTable';
import { RequisitionTabs } from '@/features/requisitions/components/RequisitionTabs';
import { getRequisitionPoints, getRequisitions, parseRequisitionFilters } from '@/features/requisitions/queries/get-requisitions';
import { REQUISITION_ROUTES } from '@/features/requisitions/routes';
import type { RequisitionPointRef } from '@/features/requisitions/types';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession, hasRole } from '@/lib/auth/session';
import { hrefWith, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Requisições' };

/** UC-T09 — Requisições internas entre pontos de stock. */
export default async function RequisitionsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  const session = await getSession();
  if (session.user.role === 'PLATFORM_ADMIN') redirect('/plataforma/organizacoes');
  const context = await getActiveContext(session);
  const filters = parseRequisitionFilters(params);
  const [data, points] = await Promise.all([getRequisitions(filters, contextParams(context)), getRequisitionPoints()]);
  const canCreate = hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR') && points.requesting.length > 0;
  const allPoints = [...new Map<string, RequisitionPointRef>([...points.requesting, ...points.supplying].map((p) => [p.id, p])).values()];
  const exportHref = `/api/requisitions/export${toQueryString(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])))}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Requisições"
        description={`Pedidos internos de produtos entre pontos de stock · ${context.label}${context.stockPointId ? ` › ${context.sublabel}` : ''}`}
        actions={
          <>
            <a href={exportHref} className={buttonVariants({ variant: 'secondary' })}>
              <Download aria-hidden /> Exportar
            </a>
            {canCreate && (
              <Link href={REQUISITION_ROUTES.new} className={buttonVariants()}>
                <Plus aria-hidden /> Nova Requisição
              </Link>
            )}
          </>
        }
      />

      <RequisitionKpis kpis={data.kpis} active={filters.kpi} hrefFor={(kpi) => hrefWith(REQUISITION_ROUTES.list, params, { kpi, status: null, page: null })} />

      <Card>
        <div className="space-y-3 p-4">
          <RequisitionTabs
            tab={filters.tab}
            status={filters.status}
            counts={data.statusCounts}
            tabHref={(tab) => hrefWith(REQUISITION_ROUTES.list, params, { tab: tab === 'ALL' ? null : tab, page: null })}
            statusHref={(status) => hrefWith(REQUISITION_ROUTES.list, params, { status, kpi: null, page: null })}
          />
          <RequisitionFilters requesting={allPoints} supplying={allPoints} />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            title="Sem requisições para os filtros aplicados"
            description={canCreate ? 'Peça produtos a outro ponto de stock criando uma requisição.' : undefined}
            action={
              canCreate ? (
                <Link href={REQUISITION_ROUTES.new} className={buttonVariants()}>
                  <Plus aria-hidden /> Nova Requisição
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            <RequisitionTable rows={data.items} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
