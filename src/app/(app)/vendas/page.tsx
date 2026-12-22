import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { requireSeller } from '@/features/sales/access';
import { SaleFilters } from '@/features/sales/components/SaleFilters';
import { SaleKpis } from '@/features/sales/components/SaleKpis';
import { SaleTable } from '@/features/sales/components/SaleTable';
import { getSalePoints, getSales, parseSaleFilters } from '@/features/sales/queries/get-sales';
import { SALE_ROUTES } from '@/features/sales/routes';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import type { SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Vendas' };

/** UC-S16 — Vendas (lista). */
export default async function SalesPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  const session = await requireSeller();
  const context = await getActiveContext(session);
  const filters = parseSaleFilters(params);
  const [data, points] = await Promise.all([getSales(filters, contextParams(context)), getSalePoints()]);
  const currency = session.organization?.currency ?? 'AOA';
  const newButton =
    points.length > 0 ? (
      <Link href={SALE_ROUTES.new} className={buttonVariants()}>
        <Plus aria-hidden /> Nova Venda
      </Link>
    ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vendas"
        description={`Vendas registadas nos pontos de venda, com saída imediata do stock · ${context.label}${context.stockPointId ? ` › ${context.sublabel}` : ''}`}
        actions={newButton}
      />

      <SaleKpis kpis={data.kpis} currency={currency} />

      <Card>
        <div className="space-y-3 p-4">
          <SaleFilters points={points} />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            title={points.length === 0 ? 'Nenhum ponto de venda disponível' : 'Sem vendas para os filtros aplicados'}
            description={
              points.length === 0
                ? 'Os seus pontos de stock não estão marcados para vender. Peça ao administrador para ativar a opção "Ponto de venda" no ponto de stock.'
                : 'Registe uma venda: o stock sai de imediato e a venda fica numerada.'
            }
            action={newButton}
          />
        ) : (
          <>
            <SaleTable rows={data.items} currency={currency} />
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
      <p className="text-xs text-muted">
        O documento de venda do StockMan não substitui a fatura. A fatura ao cliente continua a ser emitida no programa de faturação certificado.
      </p>
    </div>
  );
}
