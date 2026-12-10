import { Plus, Upload } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { getCategories } from '@/features/categories/queries/get-categories';
import { ProductFilters } from '@/features/products/components/ProductFilters';
import { getProducts } from '@/features/products/queries/get-products';
import { canManageCatalog, getSession } from '@/lib/auth/session';
import { formatMoney, param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Produtos' };

function positiveInt(value: string | undefined, fallback: number, allowed?: number[]): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) return fallback;
  return allowed && !allowed.includes(n) ? fallback : n;
}

/** UC-S05 — Catálogo de produtos (sem imagem por produto). */
export default async function ProductsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  const status = param(params, 'status');
  const query = {
    search: param(params, 'search')?.slice(0, 100),
    categoryId: param(params, 'categoryId'),
    status: status === 'ACTIVE' || status === 'INACTIVE' ? status : undefined,
    page: positiveInt(param(params, 'page'), 1),
    pageSize: positiveInt(param(params, 'pageSize'), 10, [10, 25, 50, 100]),
  };
  const [session, categories, data] = await Promise.all([getSession(), getCategories(), getProducts(query)]);
  const currency = session.organization?.currency ?? 'AOA';
  const canManage = canManageCatalog(session);

  return (
    <div>
      <PageHeader
        title="Produtos"
        description={`${data.total} produto(s) no catálogo de ${session.organization?.name ?? ''}`}
        actions={
          canManage && (
            <>
              <Link href={ROUTES.products.import} className={buttonVariants({ variant: 'secondary' })}>
                <Upload aria-hidden /> Importar
              </Link>
              <Link href={ROUTES.products.new} className={buttonVariants()}>
                <Plus aria-hidden /> Novo Produto
              </Link>
            </>
          )
        }
      />
      <Card>
        <div className="p-4">
          <ProductFilters categories={categories} />
        </div>
        {data.items.length === 0 ? (
          <EmptyState title="Sem produtos para os filtros aplicados" />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Nome do Produto</TH>
                  <TH>Categoria</TH>
                  <TH>SKU</TH>
                  <TH>Unidade</TH>
                  <TH className="text-right">Custo</TH>
                  <TH className="text-right">Venda</TH>
                  <TH>Validade</TH>
                  <TH>Estado</TH>
                </tr>
              </THead>
              <TBody>
                {data.items.map((p) => (
                  <TR key={p.id}>
                    <TD>
                      <Link href={ROUTES.products.edit(p.id)} className="font-medium hover:text-link hover:underline">
                        {p.name}
                      </Link>
                    </TD>
                    <TD className="text-muted">{p.categoryName}</TD>
                    <TD className="font-mono text-xs">{p.sku}</TD>
                    <TD>{p.unitCode}</TD>
                    <TD className="text-right tabular-nums">{formatMoney(p.costPrice, currency, 2)}</TD>
                    <TD className="text-right tabular-nums">{p.salePrice === null ? '—' : formatMoney(p.salePrice, currency, 2)}</TD>
                    <TD>{p.tracksExpiry ? <Badge tone="expiring">Lotes</Badge> : <span className="text-muted">—</span>}</TD>
                    <TD>{p.status === 'ACTIVE' ? <Badge tone="ok" dot>Ativo</Badge> : <Badge dot>Inativo</Badge>}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
