import { Download, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { AdjustmentFilters } from '@/features/adjustments/components/AdjustmentFilters';
import { AdjustmentKpis } from '@/features/adjustments/components/AdjustmentKpis';
import { AdjustmentTable } from '@/features/adjustments/components/AdjustmentTable';
import { AdjustmentTabs } from '@/features/adjustments/components/AdjustmentTabs';
import { getAdjustmentPoints, getAdjustments, parseAdjustmentFilters } from '@/features/adjustments/queries/get-adjustments';
import { ADJUSTMENT_ROUTES } from '@/features/adjustments/routes';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { canManageStock, getSession } from '@/lib/auth/session';
import { hrefWith, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Ajustes e Quebras' };

/** UC-S09 — Ajustes e Quebras (lista). */
export default async function AdjustmentsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  const session = await getSession();
  if (session.user.role === 'PLATFORM_ADMIN') redirect('/plataforma/organizacoes');
  const context = await getActiveContext(session);
  const filters = parseAdjustmentFilters(params);
  const [data, points] = await Promise.all([getAdjustments(filters, contextParams(context)), getAdjustmentPoints()]);
  const currency = session.organization?.currency ?? 'AOA';
  const canCreate = canManageStock(session);
  const exportHref = `/api/adjustments/export${toQueryString(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])))}`;
  const newButton = canCreate ? (
    <Link href={ADJUSTMENT_ROUTES.new} className={buttonVariants()}>
      <Plus aria-hidden /> Novo Ajuste
    </Link>
  ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ajustes e Quebras"
        description={`Quebras, perdas, consumo interno e correções, com motivo e aprovação · ${context.label}${context.stockPointId ? ` › ${context.sublabel}` : ''}`}
        actions={
          <>
            <a href={exportHref} className={buttonVariants({ variant: 'secondary' })}>
              <Download aria-hidden /> Exportar
            </a>
            {newButton}
          </>
        }
      />

      <AdjustmentKpis kpis={data.kpis} currency={currency} hrefFor={(tab) => hrefWith(ADJUSTMENT_ROUTES.list, params, { tab, page: null })} />

      <Card>
        <div className="space-y-3 p-4">
          <AdjustmentTabs
            active={filters.tab}
            counts={data.tabs}
            hrefFor={(tab) => hrefWith(ADJUSTMENT_ROUTES.list, params, { tab: tab === 'ALL' ? null : tab, page: null })}
          />
          <AdjustmentFilters points={points} />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            title="Sem ajustes para os filtros aplicados"
            description={canCreate ? 'Registe uma quebra, perda ou correção de stock com o respetivo motivo.' : undefined}
            action={newButton}
          />
        ) : (
          <>
            <AdjustmentTable rows={data.items} currency={currency} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
