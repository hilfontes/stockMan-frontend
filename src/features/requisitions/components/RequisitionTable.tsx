import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatDate, formatQuantity } from '@/lib/utils';
import { REQUISITION_ROUTES } from '../routes';
import type { RequisitionListRow } from '../types';
import { RequisitionStatusBadge } from './RequisitionStatusBadge';

const SIDE_LABEL: Record<RequisitionListRow['side'], string> = { REQUESTING: 'Pedida', SUPPLYING: 'A atender', BOTH: 'Pedida e a atender' };

function primaryAction(row: RequisitionListRow): { label: string; href: string } | null {
  if (row.actions.includes('FULFIL')) return { label: 'Atender', href: REQUISITION_ROUTES.detail(row.id) };
  if (row.actions.includes('EDIT')) return { label: 'Editar', href: REQUISITION_ROUTES.edit(row.id) };
  return null;
}

/** UC-T09 — lista de requisições internas. */
export function RequisitionTable({ rows }: { rows: RequisitionListRow[] }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Table>
      <THead>
        <tr>
          <TH>Requisição</TH>
          <TH>Requisitante → Fornecedor</TH>
          <TH>Estado</TH>
          <TH className="text-right">Linhas</TH>
          <TH className="text-right">Pedida</TH>
          <TH className="text-right">Atendida</TH>
          <TH className="text-right">Por atender</TH>
          <TH>Necessária até</TH>
          <TH>Criada</TH>
          <TH className="text-right">Ação</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((r) => {
          const action = primaryAction(r);
          const late = !!r.neededBy && r.neededBy.slice(0, 10) < today && r.remainingQty > 0 && ['SUBMITTED', 'IN_ANALYSIS', 'PARTIALLY_FULFILLED'].includes(r.status);
          return (
            <TR key={r.id}>
              <TD>
                <Link href={REQUISITION_ROUTES.detail(r.id)} className="font-medium hover:text-link hover:underline">
                  {r.number ?? 'Rascunho'}
                </Link>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  <Badge tone="neutral">{SIDE_LABEL[r.side]}</Badge>
                  {r.interUnit && <Badge tone="info">Entre UN</Badge>}
                </div>
              </TD>
              <TD>
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span title={r.requesting.businessUnitName}>{r.requesting.name}</span>
                  <ArrowRight className="size-3.5 shrink-0 rotate-180 text-muted" aria-label="pede a" />
                  <span title={r.supplying.businessUnitName}>{r.supplying.name}</span>
                </div>
                {r.interUnit && (
                  <p className="text-xs text-muted">
                    {r.requesting.businessUnitCode} ← {r.supplying.businessUnitCode}
                  </p>
                )}
              </TD>
              <TD>
                <RequisitionStatusBadge status={r.status} balanceOpen={r.balanceOpen} priority={r.priority} />
              </TD>
              <TD className="text-right tabular-nums">{r.lineCount}</TD>
              <TD className="text-right tabular-nums">{formatQuantity(r.requestedQty)}</TD>
              <TD className="text-right tabular-nums">
                {formatQuantity(r.fulfilledQty)}
                {r.transferCount > 0 && <p className="text-xs text-muted">{r.transferCount} remessa(s)</p>}
              </TD>
              <TD className={cn('text-right tabular-nums', r.remainingQty > 0 && r.fulfilledQty > 0 && 'text-status-low')}>{formatQuantity(r.remainingQty)}</TD>
              <TD className={cn('whitespace-nowrap', late && 'text-status-out')}>{formatDate(r.neededBy)}</TD>
              <TD className="whitespace-nowrap">
                {formatDate(r.createdAt)}
                <p className="text-xs text-muted">{r.createdBy?.name ?? '—'}</p>
              </TD>
              <TD className="text-right">
                {action ? (
                  <Link href={action.href} className={buttonVariants({ size: 'sm' })}>
                    {action.label}
                  </Link>
                ) : (
                  <Link href={REQUISITION_ROUTES.detail(r.id)} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                    Ver
                  </Link>
                )}
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
