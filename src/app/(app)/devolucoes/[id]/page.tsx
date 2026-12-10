import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { DOCUMENT_TYPE_LABEL } from '@/features/receipts/labels';
import { RECEIPT_ROUTES } from '@/features/receipts/routes';
import type { SupplierDocumentType } from '@/features/receipts/types';
import { ResolutionForm } from '@/features/returns/components/ResolutionForm';
import { ReturnStatusBadge } from '@/features/returns/components/ReturnStatusBadge';
import { ReturnTimeline } from '@/features/returns/components/ReturnTimeline';
import { SupplierReturnActions } from '@/features/returns/components/SupplierReturnActions';
import { copyLabel, RESOLUTION_LABEL, RETURN_REASON_LABEL } from '@/features/returns/labels';
import { getSupplierReturn } from '@/features/returns/queries/get-returns';
import { RETURN_ROUTES } from '@/features/returns/routes';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';
import { cn, formatDate, formatDateTime, formatMoney, formatQuantity, param, type SearchParamsRecord } from '@/lib/utils';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const detail = await getSupplierReturn(id).catch(() => null);
  return { title: detail?.ret.number ?? 'Devolução a Fornecedor' };
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

/** UC-T10 — detalhe da devolução a fornecedor. */
export default async function SupplierReturnDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  const { id } = await params;
  const query = await searchParams;
  const [session, detail] = await Promise.all([
    getSession(),
    getSupplierReturn(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
  ]);
  const currency = session.organization?.currency ?? detail.point.currency;
  const r = detail.ret;
  const message = param(query, 'msg');
  const linked = r.receiptId !== null;
  const issueFor = (productId: string, lotNumber: string | null) =>
    detail.stockIssues.find((s) => s.productId === productId && (s.lotNumber === null || s.lotNumber === lotNumber));
  const canResolve = detail.actions.includes('RESOLVE');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href={RETURN_ROUTES.supplierList} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Devoluções a fornecedor
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{r.number ?? 'Rascunho de devolução'}</h1>
            <ReturnStatusBadge status={r.status} />
            <Badge tone="info">{RETURN_REASON_LABEL[r.reason]}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            {detail.point.name} ({detail.point.businessUnitName}) → {detail.supplier.name} · NIF {detail.supplier.nif}
          </p>
        </div>
        <SupplierReturnActions detail={detail} currency={currency} />
      </div>

      {message && <Alert tone="success">{message}</Alert>}
      {r.status === 'DRAFT' && detail.requiresApproval && (
        <Alert tone="info">
          O valor ({formatMoney(detail.totals.value, currency, 2)}) excede o limite de aprovação da UN ({formatMoney(detail.approvalLimit, currency)}): ao submeter, a devolução
          aguarda aprovação do Administrador da UN.
        </Alert>
      )}
      {r.status === 'PENDING_APPROVAL' && (
        <Alert tone="info">
          Valor acima do limite de {formatMoney(detail.approvalLimit, currency)} da UN: aguarda aprovação do Administrador da UN (que não pode ser quem a criou).
        </Alert>
      )}
      {r.status === 'APPROVED' && <Alert tone="info">Aprovada — aguarda que o operador confirme a saída da mercadoria para o fornecedor.</Alert>}
      {detail.stockIssues.length > 0 && (
        <Alert tone="error">Há {detail.stockIssues.length} linha(s) com stock insuficiente no ponto: reduza as quantidades ou regularize o stock antes de avançar.</Alert>
      )}
      {r.status === 'REJECTED' && r.rejectionReason && (
        <Alert tone="error">
          Rejeitada por {r.users.rejectedBy?.name ?? '—'} em {formatDateTime(r.rejectedAt)}: {r.rejectionReason}
        </Alert>
      )}
      {r.status === 'CANCELLED' && r.cancellationReason && (
        <Alert tone="error">
          Cancelada por {r.users.cancelledBy?.name ?? '—'} em {formatDateTime(r.cancelledAt)}: {r.cancellationReason}
        </Alert>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Info label="Fornecedor">
                  {detail.supplier.name}
                  <span className="block text-xs text-muted">
                    {detail.supplier.code} · NIF {detail.supplier.nif}
                  </span>
                </Info>
                <Info label="Receção original">
                  {detail.receipt ? (
                    <>
                      <Link href={RECEIPT_ROUTES.detail(detail.receipt.id)} className="text-link hover:underline">
                        {detail.receipt.number ?? '—'}
                      </Link>
                      {detail.receipt.documentNumber && (
                        <span className="block text-xs text-muted">
                          {detail.receipt.documentType ? DOCUMENT_TYPE_LABEL[detail.receipt.documentType as SupplierDocumentType] : 'Doc.'} {detail.receipt.documentNumber}
                        </span>
                      )}
                    </>
                  ) : (
                    '—'
                  )}
                </Info>
                <Info label="Criada por">
                  {r.users.createdBy?.name ?? '—'} · {formatDateTime(r.createdAt)}
                </Info>
                <Info label="Submetida">{formatDateTime(r.submittedAt)}</Info>
                <Info label="Aprovada">{r.approvedAt ? `${formatDateTime(r.approvedAt)} · ${r.users.approvedBy?.name ?? 'automática (dentro do limite)'}` : '—'}</Info>
                <Info label="Saída confirmada">{r.shippedAt ? `${formatDateTime(r.shippedAt)} · ${r.users.shippedBy?.name ?? ''}` : '—'}</Info>
                <Info label="Limite de aprovação da UN">{formatMoney(detail.approvalLimit, currency)}</Info>
                <Info label="Nota de Devolução">{r.status === 'SHIPPED' ? (r.printCount ? `${r.printCount} impressão(ões) · próxima: ${copyLabel(r.printCount)}` : 'Por imprimir') : '—'}</Info>
              </dl>
              {r.notes && (
                <div className="mt-4">
                  <p className="text-xs text-muted">Observações</p>
                  <p className="mt-0.5 text-sm whitespace-pre-line">{r.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Produtos</CardTitle>
              <span className="text-sm text-muted">
                {detail.totals.lines} linha(s) · {formatQuantity(detail.totals.quantity)} un. · {formatMoney(detail.totals.value, currency, 2)}
              </span>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <Table>
                <THead>
                  <tr>
                    <TH>Produto</TH>
                    <TH>Lote / Validade</TH>
                    {linked && <TH className="text-right">Recebida</TH>}
                    <TH className="text-right">Quantidade</TH>
                    {r.status !== 'SHIPPED' && <TH className="text-right">Disponível</TH>}
                    <TH className="text-right">Custo unit.</TH>
                    <TH className="text-right">Valor</TH>
                  </tr>
                </THead>
                <TBody>
                  {r.lines.map((l) => {
                    const issue = issueFor(l.productId, l.lotNumber);
                    const available = l.stock.lotQuantity === null ? l.stock.available : Math.min(l.stock.available, l.stock.lotQuantity);
                    return (
                      <TR key={l.id} className="align-top">
                        <TD>
                          <p className="font-medium">{l.product.name}</p>
                          <p className="font-mono text-xs text-muted">{l.product.sku}</p>
                          {l.notes && <p className="mt-1 text-xs text-muted italic">{l.notes}</p>}
                          {issue && <p className="mt-1 text-xs text-status-out">Stock insuficiente: disponível {formatQuantity(issue.available)}</p>}
                        </TD>
                        <TD className="whitespace-nowrap">{l.lotNumber ? `${l.lotNumber} · ${formatDate(l.expiryDate)}` : '—'}</TD>
                        {linked && <TD className="text-right tabular-nums">{l.receivedQty === null ? '—' : formatQuantity(l.receivedQty)}</TD>}
                        <TD className="text-right tabular-nums">
                          {formatQuantity(l.quantity)} <span className="text-xs text-muted">{l.product.unitCode}</span>
                        </TD>
                        {r.status !== 'SHIPPED' && <TD className={cn('text-right tabular-nums', issue && 'text-status-out')}>{formatQuantity(available)}</TD>}
                        <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.unitCost, currency, 2)}</TD>
                        <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.value, currency, 2)}</TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          {r.status === 'SHIPPED' && (
            <Card>
              <CardHeader>
                <CardTitle>Resolução com o fornecedor</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {r.resolution ? (
                  <div className="text-sm">
                    <p className="font-medium">{RESOLUTION_LABEL[r.resolution]}</p>
                    {r.resolutionNote && <p className="mt-1 whitespace-pre-line text-muted">{r.resolutionNote}</p>}
                    <p className="mt-1 text-xs text-muted">
                      {r.users.resolvedBy?.name ?? '—'} · {formatDateTime(r.resolvedAt)}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted">Ainda sem resposta do fornecedor (nota de crédito, substituição ou sem compensação).</p>
                )}
                {canResolve && <ResolutionForm returnId={r.id} resolution={r.resolution} note={r.resolutionNote} />}
              </CardContent>
            </Card>
          )}
          {r.status === 'SHIPPED' && r.number && (
            <Card>
              <CardContent className="space-y-2 text-sm">
                <Link href={`${ROUTES.movements}?document=${encodeURIComponent(r.number)}`} className="block text-link hover:underline">
                  Ver movimentos de stock desta devolução
                </Link>
                {detail.actions.includes('PRINT') && (
                  <Link href={RETURN_ROUTES.note(r.id)} target="_blank" className="block text-link hover:underline">
                    Abrir a Nota de Devolução
                  </Link>
                )}
              </CardContent>
            </Card>
          )}
          <ReturnTimeline events={detail.events} />
        </div>
      </div>
    </div>
  );
}
