import { ArrowLeftRight, Download, Upload } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { ROUTES } from '@/constants/routes';
import { CategoryStrip } from '@/features/categories/components/CategoryStrip';
import { getCategories } from '@/features/categories/queries/get-categories';
import { getStock } from '@/features/stock/queries/get-stock';
import { parseStockFilters } from '@/features/stock/schemas/stock-filters.schema';
import { StockSummaryCard } from '@/features/stock/components/StockSummaryCard';
import { StockTable } from '@/features/stock/components/StockTable';
import { StockTabs } from '@/features/stock/components/StockTabs';
import { StockToolbar } from '@/features/stock/components/StockToolbar';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { canManageStock, getSession, hasRole } from '@/lib/auth/session';
import { hrefWith, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Stock' };

interface StockPageProps {
  searchParams: Promise<SearchParamsRecord>;
}

/** UC-S06 — Consultar Stock. */
export default async function StockPage({ searchParams }: StockPageProps) {
  const params = await searchParams;
  const filters = parseStockFilters(params);
  const session = await getSession();
  const context = await getActiveContext(session);
  const [data, categories] = await Promise.all([getStock(filters, contextParams(context)), getCategories()]);

  const currency = session.organization?.currency ?? 'AOA';
  const tabHref = (tab: string) => hrefWith(ROUTES.stock, params, { tab: tab === 'ALL' ? null : tab, page: null });
  const categoryHref = (id: string | null) => hrefWith(ROUTES.stock, params, { categoryId: id, page: null });
  const stockPoints = session.businessUnits
    .filter((u) => !context.businessUnitId || u.id === context.businessUnitId)
    .flatMap((u) => u.stockPoints.map((p) => ({ id: p.id, name: `${p.name} (${u.code})` })));
  const canTransfer = hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  const exportHref = `/api/stock/export${toQueryString(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])))}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Stock"
        description={`Stock em ${context.stockPointId ? context.sublabel : `todos os ${data.context.stockPointCount} pontos`} de ${context.label}`}
        actions={
          <>
            {canManageStock(session) && (
              <span className={buttonVariants({ variant: 'secondary', className: 'cursor-not-allowed opacity-60' })} title="Importação de saldos iniciais disponível numa fase seguinte">
                <Upload aria-hidden /> Importar
              </span>
            )}
            <a href={exportHref} className={buttonVariants({ variant: 'secondary' })}>
              <Download aria-hidden /> Exportar
            </a>
            {canTransfer && (
              <Link href={`${ROUTES.transfers}/nova`} className={buttonVariants()}>
                <ArrowLeftRight aria-hidden /> Nova Remessa
              </Link>
            )}
          </>
        }
      />

      <StockSummaryCard summary={data.summary} currency={currency} hrefFor={tabHref} />
      <CategoryStrip categories={categories} activeId={filters.categoryId} hrefFor={categoryHref} />

      <Card>
        <div className="space-y-3 p-4">
          <StockTabs active={filters.tab} counts={data.tabs} hrefFor={tabHref} />
          <StockToolbar categories={categories.filter((c) => c.status === 'ACTIVE')} stockPoints={stockPoints} />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            title="Sem produtos para os filtros aplicados"
            action={
              <Link href={ROUTES.stock} className={buttonVariants({ variant: 'secondary' })}>
                Limpar filtros
              </Link>
            }
          />
        ) : (
          <>
            <StockTable rows={data.items} currency={currency} canCreateTransfer={canTransfer} canManageStock={canManageStock(session)} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
