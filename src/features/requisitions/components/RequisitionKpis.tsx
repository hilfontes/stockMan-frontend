import { ClipboardList, FilePen, Hourglass, Siren } from 'lucide-react';
import Link from 'next/link';
import { cn, formatNumber } from '@/lib/utils';
import { KPI_LABEL } from '../labels';
import type { RequisitionKpi, RequisitionKpis as Kpis } from '../types';

const ITEMS: { key: RequisitionKpi; field: keyof Kpis; icon: typeof ClipboardList; tone: string }[] = [
  { key: 'TO_FULFIL', field: 'toFulfil', icon: ClipboardList, tone: 'text-link' },
  { key: 'AWAITING', field: 'awaiting', icon: Hourglass, tone: 'text-status-watch' },
  { key: 'DRAFTS', field: 'drafts', icon: FilePen, tone: 'text-muted' },
  { key: 'URGENT', field: 'urgent', icon: Siren, tone: 'text-status-out' },
];

/** UC-T09 — indicadores clicáveis (filtram a lista). */
export function RequisitionKpis({ kpis, active, hrefFor }: { kpis: Kpis; active?: RequisitionKpi; hrefFor: (kpi: RequisitionKpi | null) => string }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
