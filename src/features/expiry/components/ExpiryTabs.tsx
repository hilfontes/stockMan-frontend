import Link from 'next/link';
import { cn, formatNumber } from '@/lib/utils';
import { TAB_LABEL, TAB_ORDER } from '../labels';
import type { ExpiryTab } from '../types';

export function ExpiryTabs({ active, counts, hrefFor }: { active: ExpiryTab; counts: Partial<Record<ExpiryTab, number>>; hrefFor: (tab: ExpiryTab) => string }) {
  return (
    <nav aria-label="Filtrar por validade" className="flex flex-wrap gap-2">
      {TAB_ORDER.map((tab) => {
        const selected = tab === active;
        const count = counts[tab];
        return (
          <Link
            key={tab}
            href={hrefFor(tab)}
            aria-current={selected ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
              selected ? 'border-foreground bg-foreground text-background' : 'border-border bg-surface text-foreground hover:bg-surface-muted',
            )}
          >
            {TAB_LABEL[tab]}
            {count !== undefined && <span className={cn('tabular-nums', selected ? 'text-background/70' : 'text-muted')}>{formatNumber(count)}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
