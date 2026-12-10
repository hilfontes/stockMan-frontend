import { Lock } from 'lucide-react';
import Link from 'next/link';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatDate, formatMoney, formatNumber } from '@/lib/utils';
import { TYPE_LABEL } from '../labels';
import { INVENTORY_ROUTES } from '../routes';
import type { InventoryListRow } from '../types';
import { InventoryStatusBadge } from './InventoryStatusBadge';

/** UC-S08 — lista de inventários. */
export function InventoryTable({ rows, currency }: { rows: InventoryListRow[]; currency: string }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Inventário</TH>
          <TH>Ponto de stock</TH>
          <TH>Tipo</TH>
          <TH>Estado</TH>
          <TH>Data prevista</TH>
          <TH className="text-right">Linhas</TH>
          <TH>Progresso</TH>
          <TH className="text-right">Diferenças</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((r) => {
          const pct = r.lineCount ? Math.round((r.countedCount / r.lineCount) * 100) : 0;
          return (
            <TR key={r.id}>
              <TD>
                <Link href={INVENTORY_ROUTES.detail(r.id)} className="font-medium whitespace-nowrap hover:text-link hover:underline">
                  {r.number ?? 'Rascunho'}
                </Link>
                {r.description && <p className="max-w-64 truncate text-xs text-muted">{r.description}</p>}
              </TD>
              <TD>
                {r.stockPoint.name}
                <p className="text-xs text-muted">{r.stockPoint.businessUnitName}</p>
              </TD>
              <TD className="whitespace-nowrap">{TYPE_LABEL[r.type]}</TD>
              <TD>
                <div className="flex items-center gap-1.5">
                  <InventoryStatusBadge status={r.status} />
                  {r.blockMovements && ['COUNTING', 'REVIEW', 'PENDING_APPROVAL'].includes(r.status) && (
                    <Lock className="size-3.5 text-status-low" aria-label="Movimentos bloqueados" />
                  )}
                </div>
              </TD>
              <TD className="whitespace-nowrap">{formatDate(r.plannedDate ?? r.createdAt)}</TD>
              <TD className="text-right tabular-nums">{formatNumber(r.lineCount)}</TD>
              <TD className="min-w-36">
                {r.status === 'DRAFT' || r.status === 'CANCELLED' ? (
                  <span className="text-muted">—</span>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs whitespace-nowrap text-muted tabular-nums">
                      {formatNumber(r.countedCount)}/{formatNumber(r.lineCount)}
                    </span>
                  </div>
                )}
              </TD>
              <TD className="text-right whitespace-nowrap tabular-nums">{r.differenceValue === null ? '—' : formatMoney(r.differenceValue, currency, 2)}</TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
