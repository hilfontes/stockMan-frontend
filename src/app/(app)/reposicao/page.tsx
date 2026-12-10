import { Download } from 'lucide-react';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { getCategories } from '@/features/categories/queries/get-categories';
import { ReplenishmentFilters } from '@/features/replenishment/components/ReplenishmentFilters';
import { ReplenishmentKpis, type ReplenishmentKpiKey } from '@/features/replenishment/components/ReplenishmentKpis';
import { ReplenishmentTable } from '@/features/replenishment/components/ReplenishmentTable';
import { getReplenishmentAlerts, parseAlertFilters } from '@/features/replenishment/queries/get-alerts';
import { ROUTES } from '@/constants/routes';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { canManageStock, requireRole } from '@/lib/auth/session';
import { hrefWith, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Reposição' };

/** UC-S11 — Reposição: produtos em stock baixo ou sem stock, com sugestão de remessa, requisição ou encomenda. */
export default async function ReplenishmentPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR');
  const params = await searchParams;
  const context = await getActiveContext(session);
  const filters = parseAlertFilters(params);
  const [data, categories] = await Promise.all([getReplenishmentAlerts(filters, contextParams(context)), getCategories('ACTIVE')]);

  const points = session.businessUnits
    .filter((u) => !context.businessUnitId || u.id === context.businessUnitId)
    .flatMap((u) => u.stockPoints.map((p) => ({ id: p.id, name: p.name, group: u.name })));
  const activeKpi: ReplenishmentKpiKey = filters.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : (filters.level ?? 'ALL');
  const kpiHref = (key: ReplenishmentKpiKey) =>
    hrefWith(ROUTES.replenishment, params, {
      level: key === 'OUT' || key === 'LOW' ? key : null,
      status: key === 'IN_PROGRESS' ? 'IN_PROGRESS' : null,
      page: null,
    });
  const exportHref = `/api/replenishment/export${toQueryString(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])))}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reposição"
        description={`Produtos abaixo do mínimo, sem stock primeiro · ${context.label}${context.stockPointId ? ` › ${context.sublabel}` : ''}`}
        actions={
          <a href={exportHref} className={buttonVariants({ variant: 'secondary' })}>
            <Download aria-hidden /> Exportar
          </a>
        }
      />

      <ReplenishmentKpis kpis={data.kpis} active={activeKpi} hrefFor={kpiHref} />

      <Card>
        <div className="p-4">
          <ReplenishmentFilters categories={categories.map((c) => ({ id: c.id, name: c.name }))} points={points} />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            title="Sem alertas de reposição"
            description="Nenhum produto está abaixo do mínimo nos pontos e filtros selecionados."
          />
        ) : (
          <>
            <ReplenishmentTable rows={data.items} canAct={canManageStock(session)} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
