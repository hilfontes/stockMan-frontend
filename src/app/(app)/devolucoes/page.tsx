import { Download, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { getSupplierOptions } from '@/features/receipts/queries/get-receipts';
import { ReturnFilters } from '@/features/returns/components/ReturnFilters';
import { SupplierReturnKpis } from '@/features/returns/components/SupplierReturnKpis';
import { SupplierReturnTable } from '@/features/returns/components/SupplierReturnTable';
import { RETURN_REASON_LABEL, RETURN_TAB_LABEL } from '@/features/returns/labels';
import { getSupplierReturns, parseSupplierReturnFilters } from '@/features/returns/queries/get-returns';
import { RETURN_ROUTES } from '@/features/returns/routes';
import type { SupplierReturnReason, SupplierReturnTab } from '@/features/returns/types';
import { TransferKpis } from '@/features/transfers/components/TransferKpis';
import { TransferTable } from '@/features/transfers/components/TransferTable';
import { TransferTabs } from '@/features/transfers/components/TransferTabs';
import { getTransferPoints, getTransfers, parseTransferFilters } from '@/features/transfers/queries/get-transfers';
import type { TransferPointRef } from '@/features/transfers/types';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession, hasRole } from '@/lib/auth/session';
import { cn, formatNumber, hrefWith, param, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Devoluções' };

const SUPPLIER_TABS: SupplierReturnTab[] = ['ALL', 'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SHIPPED', 'CANCELLED'];

function pointGroups(points: TransferPointRef[]) {
  const groups = new Map<string, { label: string; options: { value: string; label: string }[] }>();
  for (const p of points) {
    const g = groups.get(p.businessUnitId) ?? { label: `${p.businessUnitName} (${p.businessUnitCode})`, options: [] };
    g.options.push({ value: p.id, label: p.name });
    groups.set(p.businessUnitId, g);
  }
  return [...groups.values()];
}

/** UC-T10 — Devoluções: a fornecedor e retornos ao ponto de origem. */
export default async function ReturnsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  const session = await getSession();
  if (session.user.role === 'PLATFORM_ADMIN') redirect('/plataforma/organizacoes');
  const context = await getActiveContext(session);
  const ctx = contextParams(context);
  const view = param(params, 'vista') === 'origem' ? 'origem' : 'fornecedor';
  const currency = session.organization?.currency ?? 'AOA';
  const canCreate = hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');

  const supplierFilters = parseSupplierReturnFilters(params);
  const transferFilters = { ...parseTransferFilters(params), type: 'RETURN' as const };
  const [supplierData, transferData, suppliers, points] = await Promise.all([
    getSupplierReturns(view === 'fornecedor' ? supplierFilters : { page: 1, pageSize: 10, tab: 'ALL' }, ctx),
    getTransfers(view === 'origem' ? transferFilters : { page: 1, pageSize: 10, tab: 'ALL', direction: 'ALL', type: 'RETURN' }, ctx),
    view === 'fornecedor' ? getSupplierOptions() : Promise.resolve([]),
    getTransferPoints(),
  ]);

  const flat = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const exportHref = view === 'fornecedor' ? `/api/returns/export${toQueryString(flat)}` : `/api/transfers/export${toQueryString({ ...flat, vista: undefined, type: 'RETURN' })}`;
  const viewHref = (v: string) => `${RETURN_ROUTES.list}?vista=${v}`;
  const ownPoints = session.businessUnits.flatMap((u) =>
    u.stockPoints.map((p) => ({ id: p.id, code: p.code, name: p.name, businessUnitId: u.id, businessUnitCode: u.code, businessUnitName: u.name })),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Devoluções"
        description={`Devoluções a fornecedor e retornos ao ponto de origem · ${context.label}${context.stockPointId ? ` › ${context.sublabel}` : ''}`}
        actions={
          <>
            <a href={exportHref} className={buttonVariants({ variant: 'secondary' })}>
              <Download aria-hidden /> Exportar
            </a>
            {canCreate && (
              <Link href={RETURN_ROUTES.new} className={buttonVariants()}>
                <Plus aria-hidden /> Nova Devolução a Fornecedor
              </Link>
            )}
          </>
        }
      />

      <nav aria-label="Tipo de devolução" className="flex gap-1 border-b border-border">
        {[
          { key: 'fornecedor', label: 'A Fornecedor', count: supplierData.tabs.ALL },
          { key: 'origem', label: 'Retornos à Origem', count: transferData.tabs.ALL },
        ].map((t) => (
          <Link
            key={t.key}
            href={viewHref(t.key)}
            aria-current={view === t.key ? 'page' : undefined}
            className={cn(
              '-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium',
              view === t.key ? 'border-primary text-link' : 'border-transparent text-muted hover:text-foreground',
            )}
          >
            {t.label}
            <span className="rounded-full bg-surface-muted px-2 text-xs tabular-nums">{formatNumber(t.count)}</span>
          </Link>
        ))}
      </nav>

      {view === 'fornecedor' ? (
        <>
          <SupplierReturnKpis
            kpis={supplierData.kpis}
            currency={currency}
            active={supplierFilters.tab}
            hrefFor={(tab) => hrefWith(RETURN_ROUTES.list, params, { tab: tab === 'ALL' ? null : tab, page: null })}
          />
          <Card>
            <div className="space-y-3 p-4">
              <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
                {SUPPLIER_TABS.map((tab) => {
                  const selected = tab === supplierFilters.tab;
                  return (
                    <Link
                      key={tab}
                      href={hrefWith(RETURN_ROUTES.list, params, { tab: tab === 'ALL' ? null : tab, page: null })}
                      aria-current={selected ? 'page' : undefined}
                      className={cn(
                        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                        selected ? 'border-foreground bg-foreground text-background' : 'border-border bg-surface text-foreground hover:bg-surface-muted',
                      )}
                    >
                      {RETURN_TAB_LABEL[tab]}
                      <span className={cn('tabular-nums', selected ? 'text-background/70' : 'text-muted')}>{formatNumber(supplierData.tabs[tab] ?? 0)}</span>
                    </Link>
                  );
                })}
              </nav>
              <ReturnFilters
                placeholder="Nº, fornecedor, receção, produto ou lote"
                selects={[
                  { name: 'pointId', label: 'Todos os pontos', groups: pointGroups(ownPoints) },
                  { name: 'supplierId', label: 'Todos os fornecedores', options: suppliers.map((s) => ({ value: s.id, label: s.name })) },
                  {
                    name: 'reason',
                    label: 'Todos os motivos',
                    options: (Object.keys(RETURN_REASON_LABEL) as SupplierReturnReason[]).map((r) => ({ value: r, label: RETURN_REASON_LABEL[r] })),
                  },
                ]}
              />
            </div>
            {supplierData.items.length === 0 ? (
              <EmptyState
                title="Sem devoluções a fornecedor para os filtros aplicados"
                description={canCreate ? 'Registe uma devolução de produtos defeituosos, fora de validade ou em excesso.' : undefined}
                action={
                  canCreate ? (
                    <Link href={RETURN_ROUTES.new} className={buttonVariants()}>
                      <Plus aria-hidden /> Nova Devolução a Fornecedor
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <>
                <SupplierReturnTable rows={supplierData.items} currency={currency} />
                <Pagination total={supplierData.total} page={supplierData.page} pageSize={supplierData.pageSize} />
              </>
            )}
          </Card>
        </>
      ) : (
        <>
          <TransferKpis kpis={transferData.kpis} active={transferFilters.kpi} hrefFor={(kpi) => hrefWith(RETURN_ROUTES.list, params, { kpi, tab: null, page: null })} />
          <Card>
            <div className="space-y-3 p-4">
              <TransferTabs
                active={transferFilters.kpi ? 'ALL' : transferFilters.tab}
                counts={transferData.tabs}
                hrefFor={(tab) => hrefWith(RETURN_ROUTES.list, params, { tab: tab === 'ALL' ? null : tab, kpi: null, page: null })}
              />
              <ReturnFilters
                placeholder="Nº da remessa ou produto"
                selects={[
                  { name: 'originStockPointId', label: 'Qualquer ponto que devolve', groups: pointGroups(points.destinations) },
                  { name: 'destinationStockPointId', label: 'Qualquer ponto de destino', groups: pointGroups(points.destinations) },
                ]}
              />
            </div>
            {transferData.items.length === 0 ? (
              <EmptyState
                title="Sem retornos à origem para os filtros aplicados"
                description="Para devolver mercadoria recebida, abra a remessa recebida e use «Devolver à Origem»."
              />
            ) : (
              <>
                <TransferTable rows={transferData.items} currency={currency} />
                <Pagination total={transferData.total} page={transferData.page} pageSize={transferData.pageSize} />
              </>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
