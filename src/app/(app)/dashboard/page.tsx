import { ClipboardCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { ROUTES } from '@/constants/routes';
import { CategoryStrip } from '@/features/categories/components/CategoryStrip';
import { getCategories } from '@/features/categories/queries/get-categories';
import { AtRiskTable } from '@/features/dashboard/components/AtRiskTable';
import { PendingTransfersCard, ValueByPointCard } from '@/features/dashboard/components/DashboardWidgets';
import { KpiCards } from '@/features/dashboard/components/KpiCards';
import { RefreshButton } from '@/features/dashboard/components/RefreshButton';
import { getDashboard } from '@/features/dashboard/queries/get-dashboard';
import { StockTabs } from '@/features/stock/components/StockTabs';
import { StockToolbar } from '@/features/stock/components/StockToolbar';
import { parseStockFilters } from '@/features/stock/schemas/stock-filters.schema';
import { stockQueryParams } from '@/features/stock/queries/get-stock';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession, hasRole } from '@/lib/auth/session';
import { DashboardLastLogins } from '@/features/audit/components/DashboardLastLogins';
import { hrefWith, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Dashboard' };

interface DashboardPageProps {
  searchParams: Promise<SearchParamsRecord>;
}

/** UC-S07 — Dashboard de Stock (página inicial). */
export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const filters = parseStockFilters(params);
  const session = await getSession();
  const context = await getActiveContext(session);
  const [data, categories] = await Promise.all([
    getDashboard(stockQueryParams(filters, contextParams(context))),
    getCategories(),
  ]);

  const currency = session.organization?.currency ?? 'AOA';
  const tabHref = (tab: string) => hrefWith(ROUTES.dashboard, params, { tab: tab === 'ALL' ? null : tab, page: null });
  const categoryHref = (id: string | null) => hrefWith(ROUTES.dashboard, params, { categoryId: id, page: null });
  const canAct = !hasRole(session, 'VIEWER');
  const canReplenish = hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  const stockPoints = session.businessUnits.flatMap((u) => u.stockPoints.map((p) => ({ id: p.id, name: `${p.name} (${u.code})` })));
  const pointsLabel = context.stockPointId ? context.sublabel : `todos os ${data.context.stockPointCount} pontos`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        description={`O que existe nas prateleiras de ${pointsLabel}, menor stock primeiro`}
        actions={
          canAct && (
            <Link href={canReplenish ? `${ROUTES.inventory}/novo` : ROUTES.inventory} className={buttonVariants({ variant: 'secondary' })}>
              <ClipboardCheck aria-hidden /> Contagem de Stock
            </Link>
          )
        }
      />

      <KpiCards kpis={data.kpis} activeTab={filters.tab} hrefFor={tabHref} />
      <CategoryStrip categories={categories} activeId={filters.categoryId} hrefFor={categoryHref} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <StockTabs active={filters.tab} counts={data.tabs} hrefFor={tabHref} shortLabels />
        <StockToolbar categories={categories.filter((c) => c.status === 'ACTIVE')} stockPoints={stockPoints} extended={false} />
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-baseline gap-3">
            <CardTitle>A Ficar Sem Stock</CardTitle>
            <span className="text-sm text-muted">Menos dias de stock primeiro</span>
          </div>
          <RefreshButton generatedAt={data.generatedAt} />
        </CardHeader>
        {data.items.length === 0 ? (
          <EmptyState title="Nada a assinalar" description="Não há produtos para os filtros aplicados no contexto ativo." />
        ) : (
          <>
            <AtRiskTable rows={data.items} canReplenish={canReplenish} showPoint={!context.stockPointId} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <PendingTransfersCard pending={data.pendingTransfers} />
        <ValueByPointCard rows={data.valueByPoint} currency={currency} />
      </div>

      {hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN') && <DashboardLastLogins />}
    </div>
  );
}
