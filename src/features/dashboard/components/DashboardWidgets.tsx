import { ArrowLeftRight } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '@/constants/routes';
import { formatMoney, formatNumber } from '@/lib/utils';
import type { DashboardResult } from '../types';

/** UC-S07 A5.1 — Remessas pendentes (atalhos para UC-T01). */
export function PendingTransfersCard({ pending }: { pending: DashboardResult['pendingTransfers'] }) {
  const items = [
    { label: 'A aprovar', value: pending.toApprove },
    { label: 'A expedir', value: pending.toShip },
    { label: 'Em trânsito', value: pending.inTransit },
    { label: 'A receber', value: pending.toReceive },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Remessas Pendentes</CardTitle>
        <Link href={ROUTES.transfers} className="inline-flex items-center gap-1 text-sm font-medium text-link hover:underline">
          <ArrowLeftRight className="size-4" aria-hidden /> Ver remessas
        </Link>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3">
        {items.map((item) => (
          <div key={item.label} className="rounded-lg bg-surface-muted/70 p-3">
            <p className="text-xs text-muted">{item.label}</p>
            <p className="text-xl font-semibold tabular-nums">{formatNumber(item.value)}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/** UC-S07 A5.2 — Valor do stock por ponto de stock (barras horizontais). */
export function ValueByPointCard({ rows, currency }: { rows: DashboardResult['valueByPoint']; currency: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Valor do Stock por Ponto</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.stockPointId}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">
                  {row.stockPointName} <span className="text-xs text-muted">· {row.businessUnitName}</span>
                </span>
                <span className="font-medium tabular-nums">{formatMoney(row.value, currency)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
                <div className="h-full rounded-full bg-primary" style={{ width: `${(row.value / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
