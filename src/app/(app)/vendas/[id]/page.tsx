import { ArrowLeft, History } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { requireSeller } from '@/features/sales/access';
import { SaleActions } from '@/features/sales/components/SaleActions';
import { SaleStatusBadge } from '@/features/sales/components/SaleBadges';
import { PAYMENT_LABEL } from '@/features/sales/labels';
import { getSale } from '@/features/sales/queries/get-sales';
import { SALE_ROUTES } from '@/features/sales/routes';
import { isApiError } from '@/lib/api/errors';
import { canManageStock } from '@/lib/auth/session';
import { formatDateTime, formatMoney, formatNumber, formatQuantity, param, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const detail = await getSale(id).catch(() => null);
  return { title: detail?.sale.number ?? 'Venda' };
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

/** UC-S16 — Detalhe da venda. */
export default async function SaleDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  const { id } = await params;
  const query = await searchParams;
  const session = await requireSeller();
  const detail = await getSale(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  const currency = session.organization?.currency ?? 'AOA';
  const s = detail.sale;
  const message = param(query, 'msg');
  // Custo e margem: só para gestores (a caixa vê apenas os valores de venda).
  const showMargin = canManageStock(session);
  const day = s.createdAt.slice(0, 10);
  const movementsHref = `${ROUTES.movements}${toQueryString({ document: s.number, from: day, to: new Date().toISOString().slice(0, 10) })}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href={SALE_ROUTES.list} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Vendas
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{s.number}</h1>
            <SaleStatusBadge status={s.status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            Registada por {s.users.createdBy?.name ?? '—'} em {formatDateTime(s.createdAt)}
          </p>
        </div>
        <SaleActions detail={detail} />
      </div>

      {message && <Alert tone="success">{message}</Alert>}
      {s.status === 'CANCELLED' && (
        <Alert tone="error">
          Anulada por {s.users.cancelledBy?.name ?? '—'} em {formatDateTime(s.cancelledAt)}
          {s.cancellationReason ? `: ${s.cancellationReason}` : ''}. Os produtos voltaram ao stock.
        </Alert>
      )}
      {s.status === 'ISSUED' && !s.fiscalDocumentNumber && (
        <Alert tone="info">Depois de emitir a fatura no programa certificado, indique aqui o número dela para ligar os dois documentos.</Alert>
      )}

      <Card>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Info label="Ponto de venda">
              <span className="font-medium">{detail.point.name}</span>
              <span className="block text-xs text-muted">
                {detail.point.code} · {detail.point.businessUnitName}
              </span>
            </Info>
            <Info label="Cliente">
              <span className="font-medium">{s.customerName}</span>
              {(s.customerNif || s.customerPhone) && (
                <span className="block text-xs text-muted">{[s.customerNif && `NIF ${s.customerNif}`, s.customerPhone && `Tel. ${s.customerPhone}`].filter(Boolean).join(' · ')}</span>
              )}
            </Info>
            <Info label="Pagamento">{PAYMENT_LABEL[s.paymentMethod]}</Info>
            <Info label="Nº da fatura">{s.fiscalDocumentNumber ? <span className="font-mono">{s.fiscalDocumentNumber}</span> : '—'}</Info>
          </dl>
          {s.notes && (
            <div className="mt-4">
              <p className="text-xs text-muted">Observações</p>
              <p className="mt-0.5 text-sm whitespace-pre-line">{s.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Produtos</CardTitle>
          <Link href={movementsHref} className="inline-flex items-center gap-1 text-sm text-link hover:underline">
            <History className="size-4" aria-hidden /> Ver em Movimentos
          </Link>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <Table>
            <THead>
              <tr>
                <TH>Produto</TH>
                <TH className="text-right">Quantidade</TH>
                <TH className="text-right">Preço unit.</TH>
                <TH className="text-right">Desc.</TH>
                <TH className="text-right">Sem IVA</TH>
                <TH className="text-right">IVA</TH>
                <TH className="text-right">Total</TH>
              </tr>
            </THead>
            <TBody>
              {s.lines.map((l) => (
                <TR key={l.id} className="align-top">
                  <TD>
                    <p className="font-medium">{l.product.name}</p>
                    <p className="font-mono text-xs text-muted">{l.product.sku}</p>
                    {l.lots.length > 0 && <p className="mt-1 text-xs text-muted">Lotes: {l.lots.map((x) => `${x.lotNumber} (${formatQuantity(x.quantity)})`).join(', ')}</p>}
                  </TD>
                  <TD className="text-right whitespace-nowrap tabular-nums">
                    {formatQuantity(l.quantity)} <span className="text-xs text-muted">{l.product.unitCode}</span>
                  </TD>
                  <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.unitPrice, currency, 2)}</TD>
                  <TD className="text-right whitespace-nowrap tabular-nums">{l.discountPct > 0 ? `${formatNumber(l.discountPct, 2)}%` : '—'}</TD>
                  <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.netAmount, currency, 2)}</TD>
                  <TD className="text-right whitespace-nowrap tabular-nums">
                    {formatMoney(l.taxAmount, currency, 2)}
                    <p className="text-xs text-muted">{formatNumber(l.taxRate, 2)}%</p>
                  </TD>
                  <TD className="text-right font-medium whitespace-nowrap tabular-nums">{formatMoney(l.total, currency, 2)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <dl className="ml-auto grid max-w-sm grid-cols-2 gap-x-6 gap-y-1 p-4 text-sm">
            {s.discountTotal > 0 && (
              <>
                <dt className="text-muted">Descontos</dt>
                <dd className="text-right tabular-nums">{formatMoney(s.discountTotal, currency, 2)}</dd>
              </>
            )}
            <dt className="text-muted">Valor sem IVA</dt>
            <dd className="text-right tabular-nums">{formatMoney(s.netTotal, currency, 2)}</dd>
            <dt className="text-muted">IVA</dt>
            <dd className="text-right tabular-nums">{formatMoney(s.taxTotal, currency, 2)}</dd>
            <dt className="text-base font-semibold">Total</dt>
            <dd className="text-right text-base font-semibold tabular-nums">{formatMoney(s.total, currency, 2)}</dd>
            {showMargin && (
              <>
                <dt className="pt-2 text-muted">Custo das mercadorias</dt>
                <dd className="pt-2 text-right text-muted tabular-nums">{formatMoney(s.costTotal, currency, 2)}</dd>
                <dt className="text-muted">Margem</dt>
                <dd className="text-right text-muted tabular-nums">{formatMoney(detail.margin, currency, 2)}</dd>
              </>
            )}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
