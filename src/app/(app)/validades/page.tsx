import { Download } from 'lucide-react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { ROUTES } from '@/constants/routes';
import { getCategories } from '@/features/categories/queries/get-categories';
import { ExpiryFilters } from '@/features/expiry/components/ExpiryFilters';
import { ExpiryKpis } from '@/features/expiry/components/ExpiryKpis';
import { ExpiryTable } from '@/features/expiry/components/ExpiryTable';
import { ExpiryTabs } from '@/features/expiry/components/ExpiryTabs';
import { TAB_LABEL } from '@/features/expiry/labels';
import { getExpiryLots, parseExpiryFilters } from '@/features/expiry/queries/get-expiry-lots';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession } from '@/lib/auth/session';
import { hrefWith, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Validades' };

/** UC-S11 — Validades: lotes expirados e a expirar, com abate, transferência e promoção. */
export default async function ExpiryPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  const session = await getSession();
  if (session.user.role === 'PLATFORM_ADMIN') redirect('/plataforma/organizacoes');
  const context = await getActiveContext(session);
  const filters = parseExpiryFilters(params);
  const [data, categories] = await Promise.all([getExpiryLots(filters, contextParams(context)), getCategories('ACTIVE')]);
  const currency = session.organization?.currency ?? 'AOA';
  const exportHref = `/api/expiry/export${toQueryString(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])))}`;
  // Pontos do contexto ativo (o filtro por ponto só faz sentido com mais de um).
  const units = session.businessUnits.filter((u) => !context.businessUnitId || u.id === context.businessUnitId);
  const pointGroups = context.stockPointId
    ? []
    : units.map((u) => ({ label: `${u.name} (${u.code})`, points: u.stockPoints.map((p) => ({ id: p.id, name: p.name })) }));
  const tabHref = (tab: string) => hrefWith(ROUTES.expiry, params, { tab, page: null });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Validades"
        description={`Lotes expirados e a expirar · ${context.label}${context.stockPointId ? ` › ${context.sublabel}` : ''}`}
        actions={
          <a href={exportHref} className={buttonVariants({ variant: 'secondary' })}>
            <Download aria-hidden /> Exportar
          </a>
        }
      />

      <ExpiryKpis kpis={data.kpis} currency={currency} hrefFor={tabHref} />

      <Card>
        <div className="space-y-3 p-4">
          <ExpiryTabs
            active={filters.tab}
            counts={{ EXPIRED: data.kpis.expired.count, EXPIRING_7: data.kpis.expiring7.count, EXPIRING_30: data.kpis.expiring30.count }}
            hrefFor={tabHref}
          />
          <ExpiryFilters pointGroups={pointGroups} categories={categories} />
          {data.canManage && (
            <p className="text-xs text-muted">
              Selecione lotes de um mesmo ponto para os abater (ajuste com motivo “Produto Expirado”), transferir para outro ponto ou marcar em promoção. Lotes
              expirados nunca são expedidos em remessas.
            </p>
          )}
        </div>
        {data.items.length === 0 ? (
          <EmptyState title={`Sem lotes — ${TAB_LABEL[filters.tab].toLowerCase()}`} description="Não há lotes com stock nestas condições para os filtros aplicados." />
        ) : (
          <>
            <ExpiryTable key={`${filters.tab}-${filters.page}`} rows={data.items} currency={currency} canManage={data.canManage} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
