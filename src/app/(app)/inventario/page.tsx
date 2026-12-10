import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { InventoryFilters } from '@/features/inventory/components/InventoryFilters';
import { InventoryKpis } from '@/features/inventory/components/InventoryKpis';
import { InventoryTable } from '@/features/inventory/components/InventoryTable';
import { TAB_LABEL, TAB_ORDER } from '@/features/inventory/labels';
import { getInventories, parseInventoryFilters } from '@/features/inventory/queries/get-inventories';
import { INVENTORY_ROUTES } from '@/features/inventory/routes';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession, hasRole } from '@/lib/auth/session';
import { cn, formatNumber, hrefWith, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Inventário' };

/** UC-S08 — Inventários (contagens físicas e regularização). */
export default async function InventoriesPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  const session = await getSession();
  if (session.user.role === 'PLATFORM_ADMIN') redirect('/plataforma/organizacoes');
  const context = await getActiveContext(session);
  const filters = parseInventoryFilters(params);
  const data = await getInventories(filters, contextParams(context));
  const currency = session.organization?.currency ?? 'AOA';
  const canCreate = hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  const pointGroups = session.businessUnits
    .filter((u) => !context.businessUnitId || u.id === context.businessUnitId)
    .map((u) => ({ label: `${u.name} (${u.code})`, points: u.stockPoints.map((p) => ({ id: p.id, name: p.name })) }));
  const tabHref = (tab: string | null) => hrefWith(INVENTORY_ROUTES.list, params, { tab: tab === 'ALL' ? null : tab, page: null });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inventário"
        description={`Contagens físicas e regularização de diferenças · ${context.label}${context.stockPointId ? ` › ${context.sublabel}` : ''}`}
        actions={
          canCreate && (
            <Link href={INVENTORY_ROUTES.new} className={buttonVariants()}>
              <Plus aria-hidden /> Novo Inventário
            </Link>
          )
        }
      />

      <InventoryKpis kpis={data.kpis} active={filters.tab} hrefFor={tabHref} />

      <Card>
        <div className="space-y-3 p-4">
          <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
            {TAB_ORDER.map((tab) => {
              const selected = tab === filters.tab;
              return (
                <Link
                  key={tab}
                  href={tabHref(tab)}
                  aria-current={selected ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                    selected ? 'border-foreground bg-foreground text-background' : 'border-border bg-surface text-foreground hover:bg-surface-muted',
                  )}
                >
                  {TAB_LABEL[tab]}
                  <span className={cn('tabular-nums', selected ? 'text-background/70' : 'text-muted')}>{formatNumber(data.tabs[tab] ?? 0)}</span>
                </Link>
              );
            })}
          </nav>
          <InventoryFilters pointGroups={pointGroups} />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            title="Sem inventários para os filtros aplicados"
            description={canCreate ? 'Abra um inventário para contar o stock de um ponto e regularizar as diferenças.' : undefined}
            action={
              canCreate ? (
                <Link href={INVENTORY_ROUTES.new} className={buttonVariants()}>
                  <Plus aria-hidden /> Novo Inventário
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            <InventoryTable rows={data.items} currency={currency} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
