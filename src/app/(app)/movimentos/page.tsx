import { Download } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { ROUTES } from '@/constants/routes';
import { getCategories } from '@/features/categories/queries/get-categories';
import { KardexSummaryCard } from '@/features/movements/components/KardexSummaryCard';
import { MovementFilters } from '@/features/movements/components/MovementFilters';
import { MovementsTable } from '@/features/movements/components/MovementsTable';
import { getMovements } from '@/features/movements/queries/get-movements';
import { isoDay, parseMovementFilters } from '@/features/movements/schemas/movement-filters.schema';
import type { MovementListResult } from '@/features/movements/types';
import { getProduct } from '@/features/products/queries/get-products';
import { isApiError } from '@/lib/api/errors';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { requireRole } from '@/lib/auth/session';
import { formatDate, hrefWith, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Movimentos' };

interface MovementsPageProps {
  searchParams: Promise<SearchParamsRecord>;
}

/** Erros de validação da API (ex.: período inválido) mostram-se na página em vez do ecrã de erro. */
async function loadMovements(load: () => Promise<MovementListResult>): Promise<{ data: MovementListResult | null; error: string | null }> {
  try {
    return { data: await load(), error: null };
  } catch (error) {
    if (isApiError(error) && [400, 403, 404, 422].includes(error.status)) return { data: null, error: error.message };
    throw error;
  }
}

/** UC-S10 — Consultar Movimentos de Stock (Kardex). */
export default async function MovementsPage({ searchParams }: MovementsPageProps) {
  const params = await searchParams;
  const filters = parseMovementFilters(params);
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR', 'VIEWER');
  const context = await getActiveContext(session);
  const scope = contextParams(context);

  const [{ data, error }, categories, product] = await Promise.all([
    loadMovements(() => getMovements(filters, scope)),
    getCategories(),
    filters.productId ? getProduct(filters.productId).catch(() => null) : Promise.resolve(null),
  ]);

  const rows = data?.items ?? [];
  const currency = session.organization?.currency ?? 'AOA';
  const firstProductRow = rows.find((r) => r.productId === filters.productId);
  const firstUserRow = rows.find((r) => r.userId === filters.userId);
  const productLabel = product ? `${product.name} (${product.sku})` : firstProductRow ? `${firstProductRow.productName} (${firstProductRow.sku})` : 'Produto selecionado';
  const stockPoints = session.businessUnits
    .filter((u) => !context.businessUnitId || u.id === context.businessUnitId)
    .flatMap((u) => u.stockPoints.map((p) => ({ id: p.id, name: `${p.name} (${u.code})` })));
  const effectiveStockPointId = filters.stockPointId ?? scope.stockPointId;
  const pointName = filters.stockPointId ? stockPoints.find((p) => p.id === filters.stockPointId)?.name : undefined;
  const scopeLabel = pointName ?? `${context.sublabel} · ${context.label}`;

  const flatParams = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const exportHref = `/api/movements/export${toQueryString({ ...flatParams, page: undefined, pageSize: undefined })}`;
  const userHref = (userId: string) => hrefWith(ROUTES.movements, params, { userId, page: null });
  const kardexUnit = rows[0]?.unitCode;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Movimentos"
        description={`${formatDate(`${filters.from}T12:00:00`)} a ${formatDate(`${filters.to}T12:00:00`)} · ${scopeLabel}`}
        actions={
          <a href={exportHref} className={buttonVariants({ variant: 'secondary' })} download>
            <Download aria-hidden /> Exportar CSV
          </a>
        }
      />

      {data?.kardex && <KardexSummaryCard kardex={data.kardex} endsToday={filters.to >= isoDay(new Date())} unitCode={kardexUnit} />}

      <Card>
        <div className="p-4">
          <MovementFilters
            from={filters.from}
            to={filters.to}
            types={filters.type ?? []}
            stockPoints={stockPoints}
            categories={categories.filter((c) => c.status === 'ACTIVE' || c.id === filters.categoryId)}
            product={filters.productId ? { id: filters.productId, label: productLabel } : null}
            user={filters.userId ? { id: filters.userId, label: firstUserRow?.userName ?? 'Utilizador selecionado' } : null}
          />
          {filters.productId && !effectiveStockPointId && !error && (
            <Alert className="mt-3">Escolha um ponto de stock para ver o Kardex do produto (saldo inicial, entradas, saídas e saldo final).</Alert>
          )}
          {error && (
            <Alert tone="error" className="mt-3">
              {error}
            </Alert>
          )}
        </div>
        {!data || rows.length === 0 ? (
          <EmptyState
            title="Sem movimentos para os filtros aplicados"
            description="Alargue o período ou remova alguns filtros."
            action={
              <Link href={ROUTES.movements} className={buttonVariants({ variant: 'secondary' })}>
                Limpar filtros
              </Link>
            }
          />
        ) : (
          <>
            <MovementsTable rows={rows} currency={currency} userHref={userHref} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
