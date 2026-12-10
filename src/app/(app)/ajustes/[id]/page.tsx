import { ArrowLeft, History } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { AdjustmentActions } from '@/features/adjustments/components/AdjustmentActions';
import { AdjustmentStatusBadge, DirectionBadge } from '@/features/adjustments/components/AdjustmentBadges';
import { AdjustmentTimeline } from '@/features/adjustments/components/AdjustmentTimeline';
import { DIRECTION_LABEL, reasonText } from '@/features/adjustments/labels';
import { getAdjustment } from '@/features/adjustments/queries/get-adjustments';
import { ADJUSTMENT_ROUTES } from '@/features/adjustments/routes';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';
import { cn, formatDate, formatDateTime, formatMoney, formatQuantity, param, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const detail = await getAdjustment(id).catch(() => null);
  return { title: detail?.adjustment.number ?? 'Ajuste' };
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

/** UC-S09 — Detalhe do ajuste (linhas, aprovação, movimentos gerados e histórico). */
export default async function AdjustmentDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  const { id } = await params;
  const query = await searchParams;
  const [session, detail] = await Promise.all([
    getSession(),
    getAdjustment(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
  ]);
  const currency = session.organization?.currency ?? 'AOA';
  const a = detail.adjustment;
  const open = a.status === 'DRAFT' || a.status === 'SUBMITTED';
  const message = param(query, 'msg');
  const productName = new Map(a.lines.map((l) => [l.productId, l.product]));
  const movementsDay = (a.approvedAt ?? a.submittedAt ?? a.createdAt).slice(0, 10);
  const movementsHref = a.number ? `${ROUTES.movements}${toQueryString({ document: a.number, from: movementsDay, to: new Date().toISOString().slice(0, 10) })}` : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href={ADJUSTMENT_ROUTES.list} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Ajustes e Quebras
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{a.number ?? 'Rascunho de ajuste'}</h1>
            <AdjustmentStatusBadge status={a.status} autoApproved={a.autoApproved} />
            <DirectionBadge direction={a.direction} />
          </div>
          <p className="mt-1 text-sm text-muted">
            Criado por {a.users.createdBy?.name ?? '—'} em {formatDateTime(a.createdAt)}
          </p>
        </div>
        <AdjustmentActions detail={detail} currency={currency} currentUserId={session.user.id} />
      </div>

      {message && <Alert tone="success">{message}</Alert>}
      {a.status === 'REJECTED' && (
        <Alert tone="error">
          Rejeitado por {a.users.rejectedBy?.name ?? '—'} em {formatDateTime(a.rejectedAt)}
          {a.rejectionReason ? `: ${a.rejectionReason}` : ''}. Nenhum movimento de stock foi gerado.
        </Alert>
      )}
      {a.status === 'CANCELLED' && (
        <Alert tone="error">
          Cancelado por {a.users.cancelledBy?.name ?? '—'} em {formatDateTime(a.cancelledAt)}.
        </Alert>
      )}
      {a.status === 'SUBMITTED' && detail.shortfalls.length === 0 && (
        <Alert tone="info">Aguarda aprovação do Administrador da UN ou de um utilizador com a permissão “Aprovar Ajustes”. O stock ainda não foi alterado.</Alert>
      )}
      {open && detail.shortfalls.length > 0 && (
        <Alert tone="error">
          O stock disponível já não chega para {detail.shortfalls.length} linha(s) de saída
          {a.status === 'SUBMITTED' ? ': a aprovação será recusada. Rejeite o ajuste ou cancele-o e registe um novo.' : ': corrija as quantidades antes de submeter.'}
        </Alert>
      )}
      {a.status === 'DRAFT' && detail.shortfalls.length === 0 && (
        <Alert tone="info">
          {detail.willAutoApprove
            ? `Valor abaixo do limite de auto-aprovação da UN (${formatMoney(detail.point.autoApproveLimit, currency, 2)}): ao submeter, o ajuste é aplicado de imediato.`
            : 'Ao submeter, o ajuste fica a aguardar aprovação.'}
        </Alert>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Info label="Ponto de stock">
                  <span className="font-medium">{detail.point.name}</span>
                  <span className="block text-xs text-muted">
                    {detail.point.code} · {detail.point.businessUnitName}
                  </span>
                </Info>
                <Info label="Tipo">{DIRECTION_LABEL[a.direction]}</Info>
                <Info label="Motivo">{reasonText(a.reason, a.reasonDescription)}</Info>
                <Info label="Valor total">{formatMoney(detail.totals.value, currency, 2)}</Info>
                <Info label="Submetido">{formatDateTime(a.submittedAt)}</Info>
                <Info label="Aprovado">
                  {a.approvedAt ? `${formatDateTime(a.approvedAt)} · ${a.autoApproved ? 'automaticamente' : (a.users.approvedBy?.name ?? '')}` : '—'}
                </Info>
              </dl>
              {a.notes && (
                <div className="mt-4">
                  <p className="text-xs text-muted">Observações</p>
                  <p className="mt-0.5 text-sm whitespace-pre-line">{a.notes}</p>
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
                    <TH>Lote</TH>
                    <TH className="text-right">Quantidade</TH>
                    {open && a.direction === 'OUT' && <TH className="text-right">Disponível</TH>}
                    <TH className="text-right">Custo unit.</TH>
                    <TH className="text-right">Valor</TH>
                  </tr>
                </THead>
                <TBody>
                  {a.lines.map((l) => {
                    const shortfall = detail.shortfalls.find((s) => s.productId === l.productId && (!s.lotNumber || s.lotNumber === l.lotNumber));
                    return (
                      <TR key={l.id} className="align-top">
                        <TD>
                          <p className="font-medium">{l.product.name}</p>
                          <p className="font-mono text-xs text-muted">{l.product.sku}</p>
                          {l.notes && <p className="mt-1 text-xs text-muted italic">{l.notes}</p>}
                          {shortfall && (
                            <p className="mt-1 text-xs font-medium text-status-out">
                              Sem stock suficiente{shortfall.lotNumber ? ` no lote ${shortfall.lotNumber}` : ''}: pedido {formatQuantity(shortfall.requested)}, disponível{' '}
                              {formatQuantity(shortfall.available)}
                            </p>
                          )}
                        </TD>
                        <TD>
                          {l.lotNumber ? (
                            <>
                              <span className="font-mono text-xs">{l.lotNumber}</span>
                              {l.expiryDate && <p className="text-xs text-muted">val. {formatDate(l.expiryDate)}</p>}
                              {l.expired && (
                                <Badge tone="out" className="mt-1">
                                  Expirado
                                </Badge>
                              )}
                            </>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </TD>
                        <TD className={cn('text-right whitespace-nowrap tabular-nums', a.direction === 'OUT' ? 'text-status-out' : 'text-status-ok')}>
                          {a.direction === 'OUT' ? '−' : '+'}
                          {formatQuantity(l.quantity)} <span className="text-xs text-muted">{l.product.unitCode}</span>
                        </TD>
                        {open && a.direction === 'OUT' && (
                          <TD className={cn('text-right tabular-nums', shortfall && 'text-status-out')}>
                            {l.stock ? formatQuantity(l.stock.available) : '—'}
                            {l.stock && l.stock.lotQuantity !== null && <p className="text-xs text-muted">lote {formatQuantity(l.stock.lotQuantity)}</p>}
                          </TD>
                        )}
                        <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.unitCost, currency, 2)}</TD>
                        <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.value, currency, 2)}</TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </CardContent>
          </Card>

          {detail.movements.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Movimentos gerados</CardTitle>
                {movementsHref && (
                  <Link href={movementsHref} className="inline-flex items-center gap-1 text-sm text-link hover:underline">
                    <History className="size-4" aria-hidden /> Ver em Movimentos
                  </Link>
                )}
              </CardHeader>
              <CardContent className="px-0 pb-0">
                <Table>
                  <THead>
                    <tr>
                      <TH>Data</TH>
                      <TH>Produto</TH>
                      <TH>Lote</TH>
                      <TH className="text-right">Qtd.</TH>
                      <TH className="text-right">Saldo após</TH>
                      <TH>
                        <span className="sr-only">Kardex</span>
                      </TH>
                    </tr>
                  </THead>
                  <TBody>
                    {detail.movements.map((m) => (
                      <TR key={m.id}>
                        <TD className="whitespace-nowrap">{formatDateTime(m.createdAt)}</TD>
                        <TD>{productName.get(m.productId)?.name ?? '—'}</TD>
                        <TD className="font-mono text-xs">{m.lotNumber ?? '—'}</TD>
                        <TD className={cn('text-right tabular-nums', m.direction === 'IN' ? 'text-status-ok' : 'text-status-out')}>
                          {m.direction === 'IN' ? '+' : '−'}
                          {formatQuantity(m.quantity)}
                        </TD>
                        <TD className="text-right tabular-nums">{formatQuantity(m.balanceAfter)}</TD>
                        <TD className="text-right">
                          <Link
                            href={`${ROUTES.movements}${toQueryString({ productId: m.productId, stockPointId: a.stockPointId, from: m.createdAt.slice(0, 10) })}`}
                            className="text-sm text-link hover:underline"
                          >
                            Kardex
                          </Link>
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <AdjustmentTimeline events={detail.events} />
        </div>
      </div>
    </div>
  );
}
