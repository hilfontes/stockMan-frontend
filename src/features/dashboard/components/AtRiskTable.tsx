'use client';

import { Eye, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { StockStatusBadge } from '@/features/stock/components/StockStatusBadge';
import { cn, formatQuantity, formatRelativeDay } from '@/lib/utils';
import type { StockRow } from '../types';
import { DaysLeftBar } from './DaysLeftBar';

interface AtRiskTableProps {
  rows: StockRow[];
  canReplenish: boolean;
  showPoint: boolean;
}

const keyOf = (row: StockRow) => `${row.productId}:${row.stockPointId}`;

function replenishHref(rows: StockRow[]): string {
  const lines = rows.map((r) => `${r.productId}:${r.stockPointId}:${r.suggestedQty}`).join(',');
  return `${ROUTES.transfers}/nova?repor=${encodeURIComponent(lines)}`;
}

/** UC-S07 6 — "A Ficar Sem Stock" (produto × ponto), com Repor por linha e em massa. */
export function AtRiskTable({ rows, canReplenish, showPoint }: AtRiskTableProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const chosen = rows.filter((r) => selected.has(keyOf(r)));
  const allSelected = rows.length > 0 && chosen.length === rows.length;

  const toggle = (key: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <>
      {canReplenish && (
        <div className="flex justify-end px-5 pb-3">
          <Link
            href={replenishHref(chosen)}
            aria-disabled={chosen.length === 0}
            className={cn(buttonVariants(), chosen.length === 0 && 'pointer-events-none opacity-50')}
          >
            <RefreshCw aria-hidden /> Repor {chosen.length} selecionado(s)
          </Link>
        </div>
      )}
      <Table>
        <THead>
          <tr>
            {canReplenish && (
              <TH className="w-10">
                <Checkbox
                  aria-label="Selecionar todos"
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map(keyOf)))}
                />
              </TH>
            )}
            <TH>Produto</TH>
            <TH className="text-right">Em Stock</TH>
            <TH>Dias Restantes</TH>
            <TH>A Receber</TH>
            <TH>Estado</TH>
            <TH className="w-28 text-right">
              <span className="sr-only">Ação</span>
            </TH>
          </tr>
        </THead>
        <TBody>
          {rows.map((row) => {
            const key = keyOf(row);
            const needsAction = row.status === 'LOW' || row.status === 'OUT';
            return (
              <TR key={key}>
                {canReplenish && (
                  <TD>
                    <Checkbox aria-label={`Selecionar ${row.name}`} checked={selected.has(key)} onChange={() => toggle(key)} />
                  </TD>
                )}
                <TD>
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs text-muted">
                    {row.categoryName}
                    {showPoint && row.stockPointName && ` · ${row.stockPointName}`}
                  </p>
                </TD>
                <TD className="text-right font-semibold tabular-nums">{formatQuantity(row.quantity)}</TD>
                <TD>
                  <DaysLeftBar days={row.daysLeft} />
                </TD>
                <TD className="tabular-nums">
                  {row.incoming > 0 ? (
                    <>
                      {formatQuantity(row.incoming)} <span className="text-muted">{formatRelativeDay(row.nextArrival)}</span>
                    </>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </TD>
                <TD>
                  <StockStatusBadge status={row.status} short />
                </TD>
                <TD className="text-right">
                  {needsAction && canReplenish ? (
                    <Link href={replenishHref([row])} className={buttonVariants({ size: 'sm' })}>
                      <RefreshCw aria-hidden /> Repor
                    </Link>
                  ) : (
                    <Link href={`${ROUTES.stock}/${row.productId}`} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                      <Eye aria-hidden /> Ver
                    </Link>
                  )}
                </TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
    </>
  );
}
