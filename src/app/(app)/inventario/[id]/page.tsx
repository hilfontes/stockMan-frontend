import { ArrowLeft, Lock } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ROUTES } from '@/constants/routes';
import { CountPanel } from '@/features/inventory/components/CountPanel';
import { DraftLinesTable } from '@/features/inventory/components/DraftLinesTable';
import { InventoryActions } from '@/features/inventory/components/InventoryActions';
import { InventoryStatusBadge } from '@/features/inventory/components/InventoryStatusBadge';
import { InventoryTimeline } from '@/features/inventory/components/InventoryTimeline';
import { ReconciliationPanel } from '@/features/inventory/components/ReconciliationPanel';
import { TYPE_LABEL, UNCOUNTED_LABEL } from '@/features/inventory/labels';
import { getInventory } from '@/features/inventory/queries/get-inventories';
import { INVENTORY_ROUTES } from '@/features/inventory/routes';
import { isApiError } from '@/lib/api/errors';
import { formatDate, formatDateTime, formatMoney, param, type SearchParamsRecord } from '@/lib/utils';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const detail = await getInventory(id).catch(() => null);
  return { title: detail?.inventory.number ?? 'Inventário' };
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

const when = (date: string | null, user: { name: string } | null) => (date ? `${formatDateTime(date)}${user ? ` · ${user.name}` : ''}` : '—');

/** UC-S08 — detalhe do inventário (adapta-se ao estado). */
export default async function InventoryDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  const { id } = await params;
  const query = await searchParams;
  const detail = await getInventory(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  const inv = detail.inventory;
  const message = param(query, 'msg');
  const locked = inv.blockMovements && ['COUNTING', 'REVIEW', 'PENDING_APPROVAL'].includes(inv.status);
  const scope =
    inv.type === 'CATEGORY'
      ? detail.categories.map((c) => c.name).join(', ') || '—'
      : inv.type === 'CYCLIC'
        ? `${inv.cyclicCount ?? '—'} produto(s) há mais tempo sem contagem`
        : TYPE_LABEL[inv.type];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href={INVENTORY_ROUTES.list} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Inventários
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{inv.number ?? 'Inventário'}</h1>
            <InventoryStatusBadge status={inv.status} />
            {locked && (
              <Badge tone="low">
                <Lock className="size-3" aria-hidden /> Movimentos bloqueados
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted">
            {TYPE_LABEL[inv.type]} · {detail.point.name} ({detail.point.businessUnitName}) · previsto para {formatDate(inv.plannedDate ?? inv.createdAt)}
          </p>
          {inv.description && <p className="mt-1 text-sm">{inv.description}</p>}
        </div>
        <InventoryActions detail={detail} />
      </div>

      {message && <Alert tone="success">{message}</Alert>}
      {inv.status === 'CANCELLED' && (
        <Alert tone="error">
          Cancelado por {inv.users.cancelledBy?.name ?? '—'} em {formatDateTime(inv.cancelledAt)}: {inv.cancellationReason}
        </Alert>
      )}
      {inv.status === 'REVIEW' && inv.approvalComment && (
        <Alert tone="error">Devolvido pelo aprovador: {inv.approvalComment}</Alert>
      )}
      {inv.status === 'PENDING_APPROVAL' && (
        <Alert tone="info">
          Regularização pedida por {inv.users.approvalRequestedBy?.name ?? '—'} em {formatDateTime(inv.approvalRequestedAt)}: o total das diferenças (
          {formatMoney(inv.differenceValue ?? 0, detail.point.currency, 2)}) excede o limite da UN ({formatMoney(detail.point.approvalLimit, detail.point.currency)}).
          Aguarda aprovação do Administrador da UN.
        </Alert>
      )}
      {inv.status === 'REVIEW' && inv.uncountedPolicy && detail.lines.some((l) => !l.countedBy && l.countedQty !== null) && (
        <Alert tone="info">Linhas não contadas tratadas como: {UNCOUNTED_LABEL[inv.uncountedPolicy].toLowerCase()}.</Alert>
      )}

      <Card>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Info label="Âmbito">{scope}</Info>
            <Info label="Contagem às cegas">{inv.blindCount ? 'Sim' : 'Não'}</Info>
            <Info label="Bloquear movimentos">{inv.blockMovements ? 'Sim' : 'Não'}</Info>
            <Info label="Contadores">{detail.counters.length ? detail.counters.map((c) => c.name).join(', ') : 'Qualquer operador do ponto'}</Info>
            <Info label="Criado">{when(inv.createdAt, inv.users.createdBy)}</Info>
            <Info label="Contagem iniciada">{when(inv.startedAt, inv.users.startedBy)}</Info>
            <Info label="Contagem concluída">{when(inv.countClosedAt, inv.users.countClosedBy)}</Info>
            <Info label={inv.approvedAt ? 'Aprovado / Regularizado' : 'Regularizado'}>
              {inv.regularizedAt ? when(inv.regularizedAt, inv.users.regularizedBy) : '—'}
            </Info>
          </dl>
        </CardContent>
      </Card>

      {inv.status === 'DRAFT' && <DraftLinesTable detail={detail} />}
      {inv.status === 'COUNTING' && <CountPanel detail={detail} />}
      {['REVIEW', 'PENDING_APPROVAL', 'REGULARIZED'].includes(inv.status) && <ReconciliationPanel detail={detail} />}
      {inv.status === 'CANCELLED' && <DraftLinesTable detail={detail} title="Linhas do inventário" />}

      {inv.status === 'REGULARIZED' && inv.number && (
        <Card>
          <CardContent className="text-sm">
            <Link href={`${ROUTES.movements}?document=${encodeURIComponent(inv.number)}`} className="text-link hover:underline">
              Ver os movimentos de Ajuste de Inventário deste documento
            </Link>
          </CardContent>
        </Card>
      )}

      <InventoryTimeline events={detail.events} />
    </div>
  );
}
