import { AlarmClock, CheckCheck, PackageCheck, PackageOpen, TriangleAlert, Truck } from 'lucide-react';
import Link from 'next/link';
import { cn, formatNumber } from '@/lib/utils';
import { KPI_LABEL } from '../labels';
import type { TransferKpi, TransferKpis as Kpis } from '../types';

const ITEMS: { key: TransferKpi; field: keyof Kpis; icon: typeof Truck; tone: string }[] = [
  { key: 'TO_APPROVE', field: 'toApprove', icon: CheckCheck, tone: 'text-status-watch' },
  { key: 'TO_SHIP', field: 'toShip', icon: PackageOpen, tone: 'text-link' },
  { key: 'IN_TRANSIT', field: 'inTransit', icon: Truck, tone: 'text-status-excess' },
  { key: 'OVERDUE', field: 'overdue', icon: AlarmClock, tone: 'text-status-out' },
  { key: 'TO_RECEIVE', field: 'toReceive', icon: PackageCheck, tone: 'text-status-ok' },
  { key: 'DISCREPANCIES', field: 'discrepancies', icon: TriangleAlert, tone: 'text-status-low' },
];

/** UC-T01 3 — indicadores clicáveis (filtram a lista). */
export function TransferKpis({ kpis, active, hrefFor }: { kpis: Kpis; active?: TransferKpi; hrefFor: (kpi: TransferKpi | null) => string }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {ITEMS.map(({ key, field, icon: Icon, tone }) => {
        const selected = active === key;
        return (
          <Link
            key={key}
            href={hrefFor(selected ? null : key)}
            aria-current={selected ? 'true' : undefined}
            className={cn(
              'rounded-xl border bg-surface p-4 shadow-card transition-colors hover:bg-surface-muted/60',
              selected ? 'border-primary ring-1 ring-primary' : 'border-border',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted">{KPI_LABEL[key]}</span>
              <Icon className={cn('size-4', tone)} aria-hidden />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(kpis[field])}</p>
          </Link>
        );
      })}
    </div>
  );
}
