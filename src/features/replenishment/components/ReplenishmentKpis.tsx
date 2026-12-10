import { BellRing, CircleSlash, Hourglass, TrendingDown } from 'lucide-react';
import Link from 'next/link';
import { cn, formatNumber } from '@/lib/utils';
import type { ReplenishmentKpis as Kpis } from '../types';

export type ReplenishmentKpiKey = 'ALL' | 'OUT' | 'LOW' | 'IN_PROGRESS';

const ITEMS: { key: ReplenishmentKpiKey; label: string; field: keyof Kpis; icon: typeof BellRing; tone: string }[] = [
  { key: 'ALL', label: 'Alertas abertos', field: 'open', icon: BellRing, tone: 'text-link' },
  { key: 'OUT', label: 'Sem Stock', field: 'out', icon: CircleSlash, tone: 'text-status-out' },
  { key: 'LOW', label: 'Stock Baixo', field: 'low', icon: TrendingDown, tone: 'text-status-low' },
  { key: 'IN_PROGRESS', label: 'Em tratamento', field: 'inProgress', icon: Hourglass, tone: 'text-status-excess' },
];

/** UC-S11 passo 3 — indicadores clicáveis (filtram a lista). */
export function ReplenishmentKpis({ kpis, active, hrefFor }: { kpis: Kpis; active: ReplenishmentKpiKey; hrefFor: (key: ReplenishmentKpiKey) => string }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {ITEMS.map(({ key, label, field, icon: Icon, tone }) => {
        const selected = active === key;
        return (
          <Link
            key={key}
            href={hrefFor(selected ? 'ALL' : key)}
            aria-current={selected ? 'true' : undefined}
            className={cn(
              'rounded-xl border bg-surface p-4 shadow-card transition-colors hover:bg-surface-muted/60',
              selected ? 'border-primary ring-1 ring-primary' : 'border-border',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted">{label}</span>
              <Icon className={cn('size-4', tone)} aria-hidden />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(kpis[field])}</p>
          </Link>
        );
      })}
    </div>
  );
}
