import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { getCategories } from '@/features/categories/queries/get-categories';
import { getProduct } from '@/features/products/queries/get-products';
import { ReportRunner } from '@/features/reports/components/ReportRunner';
import { getReport, getReportRecipients, getReportViews } from '@/features/reports/queries/get-reports';
import type { ReportFilters } from '@/features/reports/types';
import { getSuppliers } from '@/features/suppliers/queries/get-suppliers';
import { isApiError } from '@/lib/api/errors';
import { getActiveContext } from '@/lib/auth/context';
import { requireRole } from '@/lib/auth/session';
import { param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Relatório' };

interface ReportPageProps {
  params: Promise<{ key: string }>;
  searchParams: Promise<SearchParamsRecord>;
}

/** UC-S12 3–5 — Executar um relatório (genérico para qualquer definição do catálogo). */
export default async function ReportPage({ params, searchParams }: ReportPageProps) {
  const { key } = await params;
  const query = await searchParams;
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR', 'VIEWER');
  if (!/^[a-z0-9-]{2,80}$/.test(key)) notFound();

  const report = await getReport(key).catch((error: unknown) => {
    if (isApiError(error) && [403, 404].includes(error.status)) notFound();
    throw error;
  });
  const [views, recipients, categories, suppliers, context] = await Promise.all([
    getReportViews(key),
    getReportRecipients().catch(() => []),
    report.filters.categories ? getCategories('ACTIVE') : Promise.resolve([]),
    report.filters.suppliers ? getSuppliers({ page: 1, pageSize: 100, status: 'ACTIVE' }).then((r) => r.items).catch(() => []) : Promise.resolve([]),
    getActiveContext(session),
  ]);

  const viewId = param(query, 'view');
  const view = viewId ? views.find((v) => v.id === viewId) : undefined;
  // Sem vista: pré-preenche com o contexto ativo da barra superior (UN / ponto).
  const initial: ReportFilters = view
    ? view.filters
    : {
        businessUnitIds: context.businessUnitId && session.businessUnits.length > 1 ? [context.businessUnitId] : undefined,
        stockPointIds: context.stockPointId ? [context.stockPointId] : undefined,
        productIds: param(query, 'productId') ? [param(query, 'productId')!] : undefined,
      };
  const productIds = initial.productIds ?? [];
  const products = await Promise.all(
    productIds.map((id) =>
      getProduct(id)
        .then((p) => ({ id, label: `${p.name} (${p.sku})` }))
        .catch(() => ({ id, label: 'Produto' })),
    ),
  );
  const canSeeAllUnits = session.user.role === 'SUPER_ADMIN' || (session.user.role === 'VIEWER' && session.user.permissions.includes('VIEW_ALL_BUSINESS_UNITS'));

  return (
    <div className="space-y-5">
      <PageHeader
        title={report.title}
        description={`${report.themeLabel} · ${report.description}`}
        actions={
          <Link href={ROUTES.reports} className={buttonVariants({ variant: 'secondary' })}>
            <ArrowLeft aria-hidden /> Relatórios
          </Link>
        }
      />
      <ReportRunner
        report={report}
        units={session.businessUnits.map((u) => ({ id: u.id, code: u.code, name: u.name, stockPoints: u.stockPoints.map((p) => ({ id: p.id, name: p.name })) }))}
        canSeeAllUnits={canSeeAllUnits}
        categories={categories.map((c) => ({ id: c.id, name: c.name, parentId: c.parentId }))}
        suppliers={suppliers.map((s) => ({ id: s.id, name: s.name }))}
        initialFilters={initial}
        initialProducts={products}
        views={views}
        activeViewId={view?.id}
        recipients={recipients}
        currency={session.organization?.currency ?? 'AOA'}
        autoRun={!!view}
      />
    </div>
  );
}
