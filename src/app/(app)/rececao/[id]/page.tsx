import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { ReceiptActions } from '@/features/receipts/components/ReceiptActions';
import { ReceiptStatusBadge } from '@/features/receipts/components/ReceiptStatusBadge';
import { DOCUMENT_TYPE_LABEL, RECEIPT_STATUS_LABEL } from '@/features/receipts/labels';
import { getReceipt } from '@/features/receipts/queries/get-receipts';
import { RECEIPT_ROUTES } from '@/features/receipts/routes';
import { DocumentTimeline } from '@/features/transfers/components/DocumentTimeline';
import { isApiError } from '@/lib/api/errors';
import { getSession, hasRole } from '@/lib/auth/session';
import { cn, formatDate, formatDateTime, formatMoney, formatQuantity, param, type SearchParamsRecord } from '@/lib/utils';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const detail = await getReceipt(id).catch(() => null);
  return { title: detail?.receipt.number ?? 'Receção de Fornecedor' };
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

/** UC-T08 — detalhe da receção de fornecedor. */
export default async function ReceiptDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  const { id } = await params;
  const query = await searchParams;
  const [session, detail] = await Promise.all([
    getSession(),
    getReceipt(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
  ]);
  const currency = session.organization?.currency ?? 'AOA';
  const r = detail.receipt;
  const message = param(query, 'msg');
  const showExpected = r.lines.some((l) => l.expectedQty !== null);
  const isExpected = r.status === 'EXPECTED';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href={RECEIPT_ROUTES.list} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Receções de fornecedor
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{r.number ?? (isExpected ? 'Receção prevista' : 'Receção por confirmar')}</h1>
            <ReceiptStatusBadge status={r.status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {detail.supplier.name} · NIF {detail.supplier.nif} → {detail.point.name} ({detail.point.businessUnitName})
          </p>
        </div>
        <ReceiptActions detail={detail} canReturn={hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER')} />
      </div>

      {message && <Alert tone="success">{message}</Alert>}
      {detail.duplicates.length > 0 && (
        <Alert tone="error">
          Atenção: o documento {r.documentNumber} deste fornecedor já foi usado em{' '}
          {detail.duplicates.map((d, i) => (
            <span key={d.id}>
              {i > 0 && ', '}
              <Link href={RECEIPT_ROUTES.detail(d.id)} className="underline">
                {d.number ?? 'outra receção'}
              </Link>{' '}
              ({RECEIPT_STATUS_LABEL[d.status]})
            </span>
          ))}
          . Verifique se não é uma receção em duplicado.
        </Alert>
      )}
      {r.status === 'PENDING_APPROVAL' && (
        <Alert tone="info">Há linhas com custo acima do limite de {detail.point.costVarianceAlertPct}% da UN: a confirmação aguarda aprovação do Gestor de Stock.</Alert>
      )}
      {r.status === 'CANCELLED' && r.cancellationReason && (
        <Alert tone="error">
          Cancelada por {r.users.cancelledBy?.name ?? '—'} em {formatDateTime(r.cancelledAt)}: {r.cancellationReason}
        </Alert>
      )}
      {r.status === 'VOIDED' && r.voidReason && (
        <Alert tone="error">
          Anulada por {r.users.voidedBy?.name ?? '—'} em {formatDateTime(r.voidedAt)}: {r.voidReason}
        </Alert>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Info label="Documento">
                  {r.documentType ? DOCUMENT_TYPE_LABEL[r.documentType] : '—'} {r.documentNumber ?? ''}
                </Info>
                <Info label="Data do documento">{formatDate(r.documentDate)}</Info>
                <Info label={isExpected ? 'Chegada prevista' : 'Data de receção'}>{formatDate(isExpected ? r.expectedDate : r.receivedDate)}</Info>
                <Info label="Nº da encomenda">{r.orderNumber ?? '—'}</Info>
                <Info label="Registada por">
                  {r.users.createdBy?.name ?? '—'} · {formatDateTime(r.createdAt)}
                </Info>
                <Info label="Confirmada">{r.confirmedAt ? `${formatDateTime(r.confirmedAt)} · ${r.users.confirmedBy?.name ?? ''}` : '—'}</Info>
                <Info label="Preço de custo">{r.updateCostPrice ? 'Atualizado (custo médio ponderado)' : 'Não alterado'}</Info>
                <Info label="Validade mínima aceitável">{detail.point.minShelfLifeDays} dias</Info>
              </dl>
              {r.notes && <p className="mt-4 text-sm whitespace-pre-line">{r.notes}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Produtos</CardTitle>
              <span className="text-sm text-muted">
                {detail.totals.lines} linha(s) · {formatQuantity(detail.totals.quantity)} un.
                {detail.totals.rejected > 0 && ` · ${formatQuantity(detail.totals.rejected)} rejeitada(s)`} · {formatMoney(detail.totals.value, currency, 2)}
              </span>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <Table>
                <THead>
                  <tr>
                    <TH>Produto</TH>
                    {showExpected && <TH className="text-right">Encomendada</TH>}
                    <TH className="text-right">Recebida</TH>
                    <TH className="text-right">Rejeitada</TH>
                    <TH className="text-right">Custo unit.</TH>
                    <TH>Lote / Validade</TH>
                    <TH className="text-right">Valor</TH>
                  </tr>
                </THead>
                <TBody>
                  {r.lines.map((l) => (
                    <TR key={l.id} className="align-top">
                      <TD>
                        <p className="font-medium">{l.product.name}</p>
                        <p className="font-mono text-xs text-muted">{l.product.sku}</p>
                        {l.warnings.map((w) => (
                          <p key={w.code} className="mt-1 text-xs text-status-low">
                            {w.message}
                          </p>
                        ))}
                        {l.notes && <p className="mt-1 text-xs text-muted italic">{l.notes}</p>}
                      </TD>
                      {showExpected && <TD className="text-right tabular-nums">{l.expectedQty === null ? '—' : formatQuantity(l.expectedQty)}</TD>}
                      <TD className={cn('text-right tabular-nums', l.expectedQty !== null && !isExpected && l.quantity < l.expectedQty && 'text-status-low')}>
                        {isExpected ? '—' : formatQuantity(l.quantity)} <span className="text-xs text-muted">{l.product.unitCode}</span>
                      </TD>
                      <TD className={cn('text-right tabular-nums', l.rejectedQty > 0 && 'text-status-out')}>{l.rejectedQty ? formatQuantity(l.rejectedQty) : '—'}</TD>
                      <TD className="text-right whitespace-nowrap tabular-nums">
                        {formatMoney(l.unitCost, currency, 2)}
                        {l.costVariancePct !== null && l.costVariancePct !== 0 && (
                          <p className={cn('text-xs', Math.abs(l.costVariancePct) > detail.point.costVarianceAlertPct ? 'text-status-low' : 'text-muted')}>
                            {l.costVariancePct > 0 ? '+' : ''}
                            {l.costVariancePct}%
                          </p>
                        )}
                      </TD>
                      <TD className="whitespace-nowrap">{l.lotNumber ? `${l.lotNumber} · ${formatDate(l.expiryDate)}` : '—'}</TD>
                      <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.value, currency, 2)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          {(r.parentReceipt || detail.children.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle>Receções relacionadas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {r.parentReceipt && (
                  <p>
                    Saldo de{' '}
                    <Link href={RECEIPT_ROUTES.detail(r.parentReceipt.id)} className="text-link hover:underline">
                      {r.parentReceipt.number ?? 'receção anterior'}
                    </Link>
                  </p>
                )}
                {detail.children.map((c) => (
                  <p key={c.id}>
                    <Link href={RECEIPT_ROUTES.detail(c.id)} className="text-link hover:underline">
                      {c.number ?? 'Receção prevista'}
                    </Link>{' '}
                    <span className="text-muted">· {RECEIPT_STATUS_LABEL[c.status]}</span>
                  </p>
                ))}
              </CardContent>
            </Card>
          )}
          {r.status === 'CONFIRMED' && (
            <Card>
              <CardContent className="text-sm">
                <Link href={`${ROUTES.movements}?document=${encodeURIComponent(r.number ?? '')}`} className="text-link hover:underline">
                  Ver movimentos de stock desta receção
                </Link>
              </CardContent>
            </Card>
          )}
          <DocumentTimeline events={detail.events} />
        </div>
      </div>
    </div>
  );
}
