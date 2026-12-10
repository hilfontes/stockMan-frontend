import { ArrowLeft, History, SlidersHorizontal } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { CategoryAvatar } from '@/features/categories/components/CategoryAvatar';
import { getCategories } from '@/features/categories/queries/get-categories';
import { getProduct } from '@/features/products/queries/get-products';
import { StockParametersForm } from '@/features/stock/components/StockParametersForm';
import { StockStatusBadge } from '@/features/stock/components/StockStatusBadge';
import { getProductStock } from '@/features/stock/queries/get-stock';
import { isApiError } from '@/lib/api/errors';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { canManageStock, getSession } from '@/lib/auth/session';
import { daysUntil, formatDate, formatDateTime, formatMoney, formatQuantity, toQueryString } from '@/lib/utils';

export const metadata: Metadata = { title: 'Detalhe de stock' };

interface ProductStockPageProps {
  params: Promise<{ productId: string }>;
}

async function loadProduct(id: string) {
  try {
    return await getProduct(id);
  } catch (error) {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}

/** UC-S06 A1 — Stock por ponto, lotes/validades e últimos movimentos. */
export default async function ProductStockPage({ params }: ProductStockPageProps) {
  const { productId } = await params;
  const session = await getSession();
  const context = await getActiveContext(session);
  const product = await loadProduct(productId);
  const [detail, categories] = await Promise.all([getProductStock(productId, contextParams(context)), getCategories()]);

  const category = categories.find((c) => c.id === product.categoryId);
  const imageCategory = category?.hasImage ? category : categories.find((c) => c.id === category?.parentId) ?? category;
  const pointName = new Map(detail.points.map((p) => [p.stockPointId, p.stockPointName]));
  const currency = session.organization?.currency ?? 'AOA';
  const total = detail.points.reduce((sum, p) => sum + p.quantity, 0);
  const movementsHref = (stockPointId?: string) => `${ROUTES.movements}${toQueryString({ productId: product.id, stockPointId })}`;

  return (
    <div className="space-y-5">
      <Link href={ROUTES.stock} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Voltar ao stock
      </Link>
      <PageHeader
        title={product.name}
        description={`${product.sku} · ${category?.name ?? ''} · Custo ${formatMoney(product.costPrice, currency, 2)}`}
        actions={
          <>
            <Link href={movementsHref()} className={buttonVariants({ variant: 'secondary' })}>
              <History aria-hidden /> Ver movimentos
            </Link>
            <Link href={ROUTES.products.edit(product.id)} className={buttonVariants({ variant: 'secondary' })}>
              Ver ficha do produto
            </Link>
          </>
        }
      />

      <Card className="flex flex-wrap items-center gap-5 p-5">
        {imageCategory && <CategoryAvatar category={imageCategory} size={72} />}
        <dl className="grid flex-1 grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted">Stock total (contexto)</dt>
            <dd className="text-xl font-semibold tabular-nums">{formatQuantity(total)}</dd>
          </div>
          <div>
            <dt className="text-muted">Mínimo / Máximo (produto)</dt>
            <dd className="font-medium tabular-nums">
              {formatQuantity(product.defaultMinStock)} / {product.defaultMaxStock === null ? '—' : formatQuantity(product.defaultMaxStock)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Controla validade</dt>
            <dd className="font-medium">{product.tracksExpiry ? `Sim (alerta ${product.expiryAlertDays} dias)` : 'Não'}</dd>
          </div>
          <div>
            <dt className="text-muted">Estado</dt>
            <dd>{product.status === 'ACTIVE' ? <Badge tone="ok">Ativo</Badge> : <Badge>Inativo</Badge>}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Stock por ponto de stock</CardTitle>
        </CardHeader>
        <Table>
          <THead>
            <tr>
              <TH>Ponto</TH>
              <TH className="text-right">Físico</TH>
              <TH className="text-right">Reservado</TH>
              <TH className="text-right">Disponível</TH>
              <TH className="text-right">A Receber</TH>
              <TH className="text-right">Mínimo</TH>
              <TH className="text-right">Máximo</TH>
              <TH className="text-right">Dias restantes</TH>
              <TH>Estado</TH>
              <TH>
                <span className="sr-only">Movimentos</span>
              </TH>
            </tr>
          </THead>
          <TBody>
            {detail.points.map((p) => (
              <TR key={p.stockPointId}>
                <TD>
                  <p className="font-medium">{p.stockPointName}</p>
                  <p className="text-xs text-muted">{p.businessUnitName}</p>
                </TD>
                <TD className="text-right tabular-nums">{formatQuantity(p.quantity)}</TD>
                <TD className="text-right tabular-nums">{formatQuantity(p.reserved)}</TD>
                <TD className="text-right tabular-nums">{formatQuantity(p.available)}</TD>
                <TD className="text-right tabular-nums">{p.incoming ? formatQuantity(p.incoming) : '—'}</TD>
                <TD className="text-right tabular-nums">{formatQuantity(p.minStock)}</TD>
                <TD className="text-right tabular-nums">{p.maxStock === null ? '—' : formatQuantity(p.maxStock)}</TD>
                <TD className="text-right tabular-nums">{p.daysLeft === null ? '—' : `${p.daysLeft.toFixed(1)} d`}</TD>
                <TD>
                  <StockStatusBadge status={p.status} />
                </TD>
                <TD className="text-right whitespace-nowrap">
                  {canManageStock(session) && (
                    <Link
                      href={`${ROUTES.adjustments}/novo${toQueryString({ produto: product.id, ponto: p.stockPointId })}`}
                      className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                      aria-label={`Ajustar stock de ${product.name} em ${p.stockPointName}`}
                    >
                      <SlidersHorizontal aria-hidden /> Ajustar stock
                    </Link>
                  )}
                  <Link
                    href={movementsHref(p.stockPointId)}
                    className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                    aria-label={`Ver Kardex de ${product.name} em ${p.stockPointName}`}
                  >
                    <History aria-hidden /> Kardex
                  </Link>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>

      {canManageStock(session) && detail.points.length > 0 && (
        <Card id="parametros">
          <CardHeader className="pb-4">
            <div>
              <CardTitle>Parâmetros de stock por ponto</CardTitle>
              <p className="mt-1 text-sm text-muted">Deixe vazio para usar o mínimo/máximo definido no produto.</p>
            </div>
          </CardHeader>
          <StockParametersForm
            productId={product.id}
            points={detail.points}
            defaults={{ min: product.defaultMinStock, max: product.defaultMaxStock }}
          />
        </Card>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Lotes e validades</CardTitle>
          </CardHeader>
          {detail.lots.length === 0 ? (
            <EmptyState title="Sem lotes com stock" />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Lote</TH>
                  <TH>Ponto</TH>
                  <TH>Validade</TH>
                  <TH className="text-right">Quantidade</TH>
                </tr>
              </THead>
              <TBody>
                {detail.lots.map((lot) => {
                  const days = daysUntil(lot.expiryDate);
                  return (
                    <TR key={`${lot.stockPointId}-${lot.lotNumber}`}>
                      <TD className="font-mono text-xs">{lot.lotNumber}</TD>
                      <TD>{pointName.get(lot.stockPointId) ?? '—'}</TD>
                      <TD>
                        {formatDate(lot.expiryDate)}{' '}
                        {days <= product.expiryAlertDays && (
                          <Badge tone={days < 0 ? 'out' : 'expiring'} className="ml-1">
                            {days < 0 ? 'Expirado' : `${days} d`}
                          </Badge>
                        )}
                      </TD>
                      <TD className="text-right tabular-nums">{formatQuantity(lot.quantity)}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Últimos movimentos</CardTitle>
            <Link href={movementsHref()} className="text-sm text-link hover:underline">
              Ver todos
            </Link>
          </CardHeader>
          {detail.movements.length === 0 ? (
            <EmptyState title="Sem movimentos" />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Data</TH>
                  <TH>Documento</TH>
                  <TH>Ponto</TH>
                  <TH className="text-right">Qtd.</TH>
                  <TH className="text-right">Saldo</TH>
                </tr>
              </THead>
              <TBody>
                {detail.movements.map((m) => (
                  <TR key={m.id}>
                    <TD className="whitespace-nowrap">{formatDateTime(m.createdAt)}</TD>
                    <TD className="font-mono text-xs">{m.documentNumber}</TD>
                    <TD>{pointName.get(m.stockPointId) ?? '—'}</TD>
                    <TD className={`text-right tabular-nums ${m.direction === 'IN' ? 'text-status-ok' : 'text-status-out'}`}>
                      {m.direction === 'IN' ? '+' : '−'}
                      {formatQuantity(m.quantity)}
                    </TD>
                    <TD className="text-right tabular-nums">{formatQuantity(m.balanceAfter)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
