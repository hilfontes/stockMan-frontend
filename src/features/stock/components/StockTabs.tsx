import Link from 'next/link';
import type { StockCounts, StockTab } from '@/features/dashboard/types';
import { cn, formatNumber } from '@/lib/utils';

const TABS: { key: StockTab; label: string; count: (c: StockCounts) => number }[] = [
  { key: 'ALL', label: 'Todos', count: (c) => c.all },
  { key: 'LOW', label: 'Stock Baixo', count: (c) => c.low },
  { key: 'OUT', label: 'Sem Stock', count: (c) => c.out },
  { key: 'EXCESS', label: 'Excesso', count: (c) => c.excess },
  { key: 'EXPIRING', label: 'A Expirar', count: (c) => c.expiring },
];

interface StockTabsProps {
  active: StockTab;
  counts: StockCounts;
  hrefFor: (tab: StockTab) => string;
  shortLabels?: boolean;
}

/** Separadores rápidos de estado com contador (UC-S06 5.2 / UC-S07 5). */
export function StockTabs({ active, counts, hrefFor, shortLabels }: StockTabsProps) {
  return (
    <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
      {TABS.map((tab) => {
        const selected = tab.key === active;
        const label = shortLabels ? tab.label.replace('Stock Baixo', 'Baixo') : tab.label;
        return (
          <Link
            key={tab.key}
            href={hrefFor(tab.key)}
            aria-current={selected ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
              selected
                ? 'border-foreground bg-foreground text-background'
                : 'border-border bg-surface text-foreground hover:bg-surface-muted',
            )}
          >
            {label}
            <span className={cn('tabular-nums', selected ? 'text-background/70' : 'text-muted')}>{formatNumber(tab.count(counts))}</span>
          </Link>
        );
      })}
    </nav>
  );
}
