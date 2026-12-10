import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { RequisitionActions } from '@/features/requisitions/components/RequisitionActions';
import { SupplyingAvailabilityCell } from '@/features/requisitions/components/RequisitionEditor';
import { RequisitionStatusBadge } from '@/features/requisitions/components/RequisitionStatusBadge';
import { RequisitionTimeline } from '@/features/requisitions/components/RequisitionTimeline';
import { STATUS_LABEL as REQUISITION_STATUS_LABEL } from '@/features/requisitions/labels';
import { getRequisition, getRequisitionPoints } from '@/features/requisitions/queries/get-requisitions';
import { REQUISITION_ROUTES } from '@/features/requisitions/routes';
import type { RequisitionDetail } from '@/features/requisitions/types';
import { TransferStatusBadge } from '@/features/transfers/components/TransferStatusBadge';
import { TRANSFER_ROUTES } from '@/features/transfers/routes';
import { isApiError } from '@/lib/api/errors';
import { cn, formatDate, formatDateTime, formatQuantity, param, type SearchParamsRecord } from '@/lib/utils';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const requisition = await getRequisition(id).catch(() => null);
  return { title: requisition?.header.number ?? 'Requisição' };
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

function PointCard({ title, point, hint }: { title: string; point: RequisitionDetail['requesting']; hint?: string }) {
  return (
    <div className="min-w-0 flex-1 rounded-lg border border-border p-4">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">{title}</p>
      <p className="mt-1 font-semibold">{point.name}</p>
      <p className="text-sm text-muted">
        {point.code} · {point.businessUnitName}
      </p>
      {!point.active && <p className="mt-1 text-xs text-status-out">Ponto inativo</p>}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** UC-T09 — Detalhe da requisição interna. */
export default async function RequisitionDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  const { id } = await params;
  const query = await searchParams;
  const [requisition, points] = await Promise.all([
    getRequisition(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
    getRequisitionPoints(),
  ]);
  const h = requisition.header;
  const message = param(query, 'msg');
  const showFulfilment = h.status !== 'DRAFT';
  const sideLabel = requisition.side.requester && requisition.side.supplier ? 'Requisitante e fornecedor' : requisition.side.supplier ? 'Fornecedor' : 'Requisitante';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href={REQUISITION_ROUTES.list} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Requisições
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{h.number ?? 'Rascunho de requisição'}</h1>
            <RequisitionStatusBadge status={h.status} balanceOpen={h.balanceOpen} priority={h.priority} />
            {requisition.interUnit && <Badge tone="info">Entre Unidades de Negócio</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted">
            Criada por {h.users.createdBy?.name ?? '—'} em {formatDateTime(h.createdAt)} · Vê como {sideLabel.toLowerCase()}
          </p>
        </div>
        <RequisitionActions requisition={requisition} supplyingOptions={points.supplying} />
      </div>

      {message && <Alert tone="success">{message}</Alert>}
      {h.status === 'REFUSED' && (
        <Alert tone="error">
          Recusada por {h.users.refusedBy?.name ?? '—'} em {formatDateTime(h.refusedAt)}: {h.refusalReason ?? '—'}
        </Alert>
      )}
      {h.status === 'CANCELLED' && (
        <Alert tone="error">
          Cancelada por {h.users.cancelledBy?.name ?? '—'} em {formatDateTime(h.cancelledAt)}: {h.cancellationReason ?? '—'}
        </Alert>
      )}
      {h.status === 'PARTIALLY_FULFILLED' && h.balanceOpen && (
        <Alert tone="info">Atendida parcialmente com saldo em aberto: o ponto fornecedor pode enviar o restante mais tarde.</Alert>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardContent className="space-y-5">
              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <PointCard title="Requisitante" point={requisition.requesting} hint="Recebe os produtos" />
                <ArrowLeft className="mx-auto size-5 shrink-0 rotate-90 text-muted sm:rotate-0" aria-hidden />
                <PointCard title="Fornecedor" point={requisition.supplying} hint="Atende o pedido e envia a remessa" />
              </div>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Info label="Necessário até">{formatDate(h.neededBy)}</Info>
                <Info label="Submetida">{formatDateTime(h.submittedAt)}</Info>
                <Info label="Em análise">{h.analysisAt ? `${formatDateTime(h.analysisAt)} · ${h.users.analysisBy?.name ?? ''}` : '—'}</Info>
                <Info label="Concluída">{formatDateTime(h.closedAt)}</Info>
              </dl>
              {h.justification && (
                <div>
                  <p className="text-xs text-muted">Justificação</p>
                  <p className="mt-0.5 text-sm whitespace-pre-line">{h.justification}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Produtos</CardTitle>
              <span className="text-sm text-muted">
                {requisition.totals.lines} linha(s) · {formatQuantity(requisition.totals.requested)} un. pedidas
                {showFulfilment && ` · ${formatQuantity(requisition.totals.fulfilled)} atendidas · ${formatQuantity(requisition.totals.remaining)} por atender`}
              </span>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <Table>
                <THead>
                  <tr>
                    <TH>Produto</TH>
                    <TH className="text-right">Pedida</TH>
                    {showFulfilment && <TH className="text-right">Atendida</TH>}
                    {showFulfilment && <TH className="text-right">Fechada</TH>}
                    {showFulfilment && <TH className="text-right">Por atender</TH>}
                    <TH className="text-right">Stock requisitante</TH>
                    <TH className="text-right">Disponível fornecedor</TH>
                  </tr>
                </THead>
                <TBody>
                  {requisition.lines.map((l) => (
                    <TR key={l.id} className="align-top">
                      <TD>
                        <p className="font-medium">{l.product.name}</p>
                        <p className="font-mono text-xs text-muted">
                          {l.product.sku} · {l.product.categoryName}
                        </p>
                        {l.notes && <p className="mt-1 text-xs text-muted italic">{l.notes}</p>}
                      </TD>
                      <TD className="text-right tabular-nums">
                        {formatQuantity(l.requestedQty)} <span className="text-xs text-muted">{l.product.unitCode}</span>
                      </TD>
                      {showFulfilment && <TD className="text-right tabular-nums">{formatQuantity(l.fulfilledQty)}</TD>}
                      {showFulfilment && <TD className="text-right tabular-nums">{l.closedQty > 0 ? formatQuantity(l.closedQty) : '—'}</TD>}
                      {showFulfilment && (
                        <TD className={cn('text-right tabular-nums', l.remaining > 0 && l.fulfilledQty > 0 && 'text-status-low')}>{formatQuantity(l.remaining)}</TD>
                      )}
                      <TD className="text-right tabular-nums">
                        {l.requestingStock ? formatQuantity(l.requestingStock.quantity) : '—'}
                        {l.requestingStock && l.requestingStock.minStock > 0 && <p className="text-xs text-muted">mín. {formatQuantity(l.requestingStock.minStock)}</p>}
                      </TD>
                      <TD className="text-right">
                        <SupplyingAvailabilityCell availability={l.supplyingStock} unitCode={l.product.unitCode} requested={l.remaining} />
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Remessas geradas</CardTitle>
            </CardHeader>
            {requisition.transfers.length === 0 ? (
              <CardContent>
                <p className="text-sm text-muted">Ainda não foi gerada nenhuma remessa para esta requisição.</p>
              </CardContent>
            ) : (
              <CardContent className="px-0 pb-0">
                <Table>
                  <THead>
                    <tr>
                      <TH>Remessa</TH>
                      <TH>Estado</TH>
                      <TH className="text-right">Quantidade</TH>
                      <TH>Criada</TH>
                      <TH>Expedida</TH>
                      <TH>Recebida</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {requisition.transfers.map((t) => (
                      <TR key={t.id}>
                        <TD>
                          <Link href={TRANSFER_ROUTES.detail(t.id)} className="font-medium text-link hover:underline">
                            {t.number ?? 'Remessa'}
                          </Link>
                        </TD>
                        <TD>
                          <TransferStatusBadge status={t.status} />
                        </TD>
                        <TD className="text-right tabular-nums">{formatQuantity(t.totalQty)}</TD>
                        <TD className="whitespace-nowrap">{formatDateTime(t.createdAt)}</TD>
                        <TD className="whitespace-nowrap">{formatDate(t.shippedAt)}</TD>
                        <TD className="whitespace-nowrap">{formatDate(t.receivedAt)}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </CardContent>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          {(requisition.parent || requisition.children.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle>Requisições relacionadas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {requisition.parent && (
                  <p>
                    Origem:{' '}
                    <Link href={REQUISITION_ROUTES.detail(requisition.parent.id)} className="text-link hover:underline">
                      {requisition.parent.number ?? 'requisição'}
                    </Link>
                  </p>
                )}
                {requisition.children.map((c) => (
                  <p key={c.id} className="flex flex-wrap items-center gap-2">
                    <Link href={REQUISITION_ROUTES.detail(c.id)} className="text-link hover:underline">
                      {c.number ?? 'Rascunho'}
                    </Link>
                    <span className="text-muted">
                      {c.supplyingName} · {REQUISITION_STATUS_LABEL[c.status]}
                    </span>
                  </p>
                ))}
              </CardContent>
            </Card>
          )}
          <RequisitionTimeline events={requisition.events} />
        </div>
      </div>
    </div>
  );
}
