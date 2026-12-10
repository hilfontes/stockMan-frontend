import { Download, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { TransferFilters } from '@/features/transfers/components/TransferFilters';
import { TransferKpis } from '@/features/transfers/components/TransferKpis';
import { TransferTable } from '@/features/transfers/components/TransferTable';
import { TransferTabs } from '@/features/transfers/components/TransferTabs';
import { getTransferPoints, getTransfers, parseTransferFilters } from '@/features/transfers/queries/get-transfers';
import { TRANSFER_ROUTES } from '@/features/transfers/routes';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession, hasRole } from '@/lib/auth/session';
import { hrefWith, param, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Remessas' };

/** UC-T01 — Consultar Remessas. */
export default async function TransfersPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  // Atalhos do dashboard ("Repor") e do stock ("Criar remessa") abrem o formulário pré-preenchido.
  const repor = param(params, 'repor');
  const produtos = param(params, 'produtos');
  if (repor || produtos) redirect(`${TRANSFER_ROUTES.new}${toQueryString({ repor, produtos })}`);

  const session = await getSession();
  if (session.user.role === 'PLATFORM_ADMIN') redirect('/plataforma/organizacoes');
  const context = await getActiveContext(session);
  const filters = parseTransferFilters(params);
  const [data, points] = await Promise.all([getTransfers(filters, contextParams(context)), getTransferPoints()]);
  const currency = session.organization?.currency ?? 'AOA';
  const canCreate = hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  const exportHref = `/api/transfers/export${toQueryString(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])))}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Remessas"
        description={`Envio de produtos entre pontos de stock · ${context.label}${context.stockPointId ? ` › ${context.sublabel}` : ''}`}
        actions={
          <>
            <a href={exportHref} className={buttonVariants({ variant: 'secondary' })}>
              <Download aria-hidden /> Exportar
            </a>
            {canCreate && (
              <Link href={TRANSFER_ROUTES.new} className={buttonVariants()}>
                <Plus aria-hidden /> Nova Remessa
              </Link>
            )}
          </>
        }
      />

      <TransferKpis kpis={data.kpis} active={filters.kpi} hrefFor={(kpi) => hrefWith(TRANSFER_ROUTES.list, params, { kpi, tab: null, page: null })} />

      <Card>
        <div className="space-y-3 p-4">
          <TransferTabs
            active={filters.kpi ? 'ALL' : filters.tab}
            counts={data.tabs}
            hrefFor={(tab) => hrefWith(TRANSFER_ROUTES.list, params, { tab: tab === 'ALL' ? null : tab, kpi: null, page: null })}
          />
          <TransferFilters origins={points.destinations} destinations={points.destinations} />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            title="Sem remessas para os filtros aplicados"
            description={canCreate ? 'Crie uma remessa para enviar produtos para outro ponto de stock.' : undefined}
            action={
              canCreate ? (
                <Link href={TRANSFER_ROUTES.new} className={buttonVariants()}>
                  <Plus aria-hidden /> Nova Remessa
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            <TransferTable rows={data.items} currency={currency} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
