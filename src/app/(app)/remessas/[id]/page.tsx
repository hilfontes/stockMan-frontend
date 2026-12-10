import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { REQUISITION_ROUTES } from '@/features/requisitions/routes';
import { TRANSFER_RETURN_REASON_LABEL } from '@/features/returns/labels';
import { DiscrepancyPanel } from '@/features/transfers/components/DiscrepancyPanel';
import { DocumentTimeline } from '@/features/transfers/components/DocumentTimeline';
import { TransferActions } from '@/features/transfers/components/TransferActions';
import { TransferStatusBadge } from '@/features/transfers/components/TransferStatusBadge';
import { STATUS_LABEL, TRANSPORT_LABEL, TYPE_LABEL } from '@/features/transfers/labels';
import { getTransfer } from '@/features/transfers/queries/get-transfers';
import { TRANSFER_ROUTES } from '@/features/transfers/routes';
import type { TransferDetail, TransferStatus } from '@/features/transfers/types';
import { isApiError } from '@/lib/api/errors';
import { getSession, hasRole } from '@/lib/auth/session';
import { cn, formatDate, formatDateTime, formatMoney, formatQuantity, param, type SearchParamsRecord } from '@/lib/utils';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const transfer = await getTransfer(id).catch(() => null);
  return { title: transfer?.header.number ?? 'Remessa' };
}

const AFTER_SHIP: TransferStatus[] = ['SHIPPED', 'RECEIVED', 'RECEIVED_WITH_DISCREPANCIES', 'CLOSED'];
const AFTER_RECEIVE: TransferStatus[] = ['RECEIVED', 'RECEIVED_WITH_DISCREPANCIES', 'CLOSED'];

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

function PointCard({ title, point }: { title: string; point: TransferDetail['origin'] }) {
  return (
    <div className="min-w-0 flex-1 rounded-lg border border-border p-4">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">{title}</p>
      <p className="mt-1 font-semibold">{point.name}</p>
      <p className="text-sm text-muted">
        {point.code} · {point.businessUnitName}
      </p>
      {point.address && <p className="mt-1 text-xs text-muted">{point.address}</p>}
    </div>
  );
}

/** UC-T01 A1 — Detalhe da remessa. */
export default async function TransferDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  const { id } = await params;
  const query = await searchParams;
  const [session, transfer] = await Promise.all([
    getSession(),
    getTransfer(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
  ]);
  const currency = session.organization?.currency ?? 'AOA';
  const h = transfer.header;
  const shipped = AFTER_SHIP.includes(h.status);
  const received = AFTER_RECEIVE.includes(h.status);
  const approvedShown = h.status !== 'DRAFT' && h.status !== 'SUBMITTED';
  const message = param(query, 'msg');
  const reserved = h.status === 'APPROVED' || h.status === 'AWAITING_DESTINATION';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href={TRANSFER_ROUTES.list} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Remessas
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{h.number ?? 'Rascunho de remessa'}</h1>
            <TransferStatusBadge status={h.status} overdue={transfer.overdue} />
            {h.type !== 'INTERNAL' && <Badge tone="info">{TYPE_LABEL[h.type]}</Badge>}
            {h.priority === 'URGENT' && <Badge tone="out">Urgente</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted">
            Criada por {h.users.createdBy?.name ?? '—'} em {formatDateTime(h.createdAt)}
            {transfer.requisition && (
              <>
                {' · Atende a '}
                <Link href={REQUISITION_ROUTES.detail(transfer.requisition.id)} className="text-link hover:underline">
                  Requisição {transfer.requisition.number ?? ''}
                </Link>
              </>
            )}
          </p>
        </div>
        <TransferActions
          transfer={transfer}
          canReturnToOrigin={
            hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER') && session.businessUnits.some((u) => u.stockPoints.some((p) => p.id === h.destinationStockPointId))
          }
        />
      </div>

      {message && <Alert tone="success">{message}</Alert>}
      {h.status === 'REJECTED' && h.rejectionReason && (
        <Alert tone="error">
          Rejeitada por {h.users.rejectedBy?.name ?? '—'} em {formatDateTime(h.rejectedAt)}: {h.rejectionReason}
        </Alert>
      )}
      {h.status === 'CANCELLED' && h.cancellationReason && (
        <Alert tone="error">
          Cancelada por {h.users.cancelledBy?.name ?? '—'} em {formatDateTime(h.cancelledAt)}: {h.cancellationReason}
        </Alert>
      )}
      {h.status === 'AWAITING_DESTINATION' && (
        <Alert tone="info">Aprovada pela origem. Aguarda que a Unidade de Negócio de destino aceite a remessa; o stock já está reservado.</Alert>
      )}
      {h.status === 'SHIPPED' && h.receivingDraft && (
        <Alert tone="info">
          Conferência em curso guardada por {h.receivingDraft.savedBy} em {formatDateTime(h.receivingDraft.savedAt)}.
        </Alert>
      )}
      {transfer.blind && <Alert tone="info">Receção às cegas: as quantidades expedidas estão ocultas até à confirmação da receção.</Alert>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardContent className="space-y-5">
              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <PointCard title="Origem" point={transfer.origin} />
                <ArrowRight className="mx-auto size-5 shrink-0 rotate-90 text-muted sm:rotate-0" aria-hidden />
                <PointCard title="Destino" point={transfer.destination} />
              </div>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Info label="Expedição prevista">{formatDate(h.expectedShipDate)}</Info>
                <Info label="Chegada prevista">{formatDate(h.expectedArrivalDate)}</Info>
                <Info label="Aprovada">{h.approvedAt ? `${formatDateTime(h.approvedAt)} · ${h.users.approvedBy?.name ?? ''}` : '—'}</Info>
                {transfer.interUnit && (
                  <Info label="Aceite pelo destino">
                    {h.destinationApprovedAt ? `${formatDateTime(h.destinationApprovedAt)} · ${h.users.destinationApprovedBy?.name ?? ''}` : '—'}
                  </Info>
                )}
                <Info label="Expedida">{h.shippedAt ? `${formatDateTime(h.shippedAt)} · ${h.users.shippedBy?.name ?? ''}` : '—'}</Info>
                <Info label="Recebida">{h.receivedAt ? `${formatDateTime(h.receivedAt)} · ${h.users.receivedBy?.name ?? ''}` : '—'}</Info>
                {shipped && (
                  <>
                    <Info label="Transporte">
                      {h.transportMode ? TRANSPORT_LABEL[h.transportMode] : '—'}
                      {h.carrierName && ` · ${h.carrierName}`}
                    </Info>
                    <Info label="Viatura / Motorista">{[h.vehiclePlate, h.driverName].filter(Boolean).join(' · ') || '—'}</Info>
                    <Info label="Volumes">
                      {h.volumes ?? '—'}
                      {h.receivedVolumes !== null && ` expedidos · ${h.receivedVolumes} recebidos`}
                    </Info>
                  </>
                )}
              </dl>
              {h.notes && (
                <div>
                  <p className="text-xs text-muted">Observações</p>
                  <p className="mt-0.5 text-sm whitespace-pre-line">{h.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Produtos</CardTitle>
              <span className="text-sm text-muted">
                {transfer.totals.lines} linha(s) · {formatQuantity(transfer.totals.quantity)} un. · {formatMoney(transfer.totals.value, currency)}
              </span>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <Table>
                <THead>
                  <tr>
                    <TH>Produto</TH>
                    <TH className="text-right">Pedida</TH>
                    {approvedShown && <TH className="text-right">Aprovada</TH>}
                    {shipped && <TH className="text-right">Expedida</TH>}
                    {received && <TH className="text-right">Recebida</TH>}
                    {received && <TH className="text-right">Danificada</TH>}
                    {!shipped && <TH className="text-right">Disponível origem</TH>}
                    {!shipped && <TH className="text-right">Stock destino</TH>}
                    <TH className="text-right">Valor</TH>
                  </tr>
                </THead>
                <TBody>
                  {transfer.lines.map((l) => {
                    const shortOfStock = !shipped && l.originStock && l.originStock.available < (l.approvedQty ?? l.requestedQty);
                    const notes = [l.notes, l.approvalNote && `Aprovação: ${l.approvalNote}`, l.shipNote && `Expedição: ${l.shipNote}`, l.receiveNote && `Receção: ${l.receiveNote}`].filter(Boolean);
                    return (
                      <TR key={l.id} className="align-top">
                        <TD>
                          <p className="font-medium">
                            {l.product.name}
                            {l.unexpected && (
                              <Badge tone="excess" className="ml-2">
                                Não prevista
                              </Badge>
                            )}
                          </p>
                          <p className="font-mono text-xs text-muted">
                            {l.product.sku}
                            {l.lotNumber && ` · Lote pedido ${l.lotNumber}`}
                          </p>
                          {l.lots.length > 0 && (
                            <ul className="mt-1 space-y-0.5 text-xs text-muted">
                              {l.lots.map((lot) => (
                                <li key={lot.lotNumber}>
                                  Lote {lot.lotNumber} (val. {formatDate(lot.expiryDate)})
                                  {!transfer.blind && ` · exp. ${formatQuantity(lot.shippedQty)}`}
                                  {lot.receivedQty !== null && ` · rec. ${formatQuantity(lot.receivedQty)}`}
                                  {lot.damagedQty ? ` · dan. ${formatQuantity(lot.damagedQty)}` : ''}
                                </li>
                              ))}
                            </ul>
                          )}
                          {notes.map((n) => (
                            <p key={n} className="mt-1 text-xs text-muted italic">
                              {n}
                            </p>
                          ))}
                        </TD>
                        <TD className="text-right tabular-nums">
                          {formatQuantity(l.requestedQty)} <span className="text-xs text-muted">{l.product.unitCode}</span>
                        </TD>
                        {approvedShown && (
                          <TD className={cn('text-right tabular-nums', l.approvedQty !== null && l.approvedQty < l.requestedQty && 'text-status-low')}>
                            {l.approvedQty === null ? '—' : formatQuantity(l.approvedQty)}
                          </TD>
                        )}
                        {shipped && <TD className="text-right tabular-nums">{l.shippedQty === null ? (transfer.blind ? 'Oculto' : '—') : formatQuantity(l.shippedQty)}</TD>}
                        {received && (
                          <TD className={cn('text-right tabular-nums', l.receivedQty !== null && l.shippedQty !== null && l.receivedQty !== l.shippedQty && 'text-status-low')}>
                            {l.receivedQty === null ? '—' : formatQuantity(l.receivedQty)}
                          </TD>
                        )}
                        {received && <TD className={cn('text-right tabular-nums', l.damagedQty ? 'text-status-out' : '')}>{l.damagedQty ? formatQuantity(l.damagedQty) : '—'}</TD>}
                        {!shipped && (
                          <TD className={cn('text-right tabular-nums', shortOfStock && 'text-status-out')}>
                            {l.originStock ? formatQuantity(l.originStock.available) : '—'}
                            {reserved && l.originStock && <p className="text-xs text-muted">reservado</p>}
                          </TD>
                        )}
                        {!shipped && <TD className="text-right tabular-nums">{l.destinationStock ? formatQuantity(l.destinationStock.quantity) : '—'}</TD>}
                        <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.value, currency)}</TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </CardContent>
          </Card>

          {transfer.discrepancies.length > 0 && <DiscrepancyPanel transferId={h.id} discrepancies={transfer.discrepancies} currency={currency} />}
        </div>

        <div className="space-y-5">
          {(transfer.parent || transfer.followUps.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle>Remessas relacionadas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {transfer.parent && (
                  <p>
                    {h.type === 'RETURN' ? 'Retorno da remessa' : 'Origem'}:{' '}
                    <Link href={TRANSFER_ROUTES.detail(transfer.parent.id)} className="text-link hover:underline">
                      {transfer.parent.number ?? 'remessa'}
                    </Link>
                    {transfer.returnReason && (
                      <span className="text-muted"> · Motivo: {TRANSFER_RETURN_REASON_LABEL[transfer.returnReason]}</span>
                    )}
                  </p>
                )}
                {transfer.followUps.map((f) => (
                  <p key={f.id} className="flex flex-wrap items-center gap-2">
                    <Link href={TRANSFER_ROUTES.detail(f.id)} className="text-link hover:underline">
                      {f.number ?? 'remessa'}
                    </Link>
                    <span className="text-muted">
                      {TYPE_LABEL[f.type]} · {STATUS_LABEL[f.status]}
                    </span>
                  </p>
                ))}
              </CardContent>
            </Card>
          )}
          <DocumentTimeline events={transfer.events} />
        </div>
      </div>
    </div>
  );
}
