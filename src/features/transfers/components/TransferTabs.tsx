import Link from 'next/link';
import { cn, formatNumber } from '@/lib/utils';
import { TAB_LABEL } from '../labels';
import type { TransferTab } from '../types';

const ORDER: TransferTab[] = ['ALL', 'DRAFT', 'SUBMITTED', 'APPROVED', 'SHIPPED', 'RECEIVED', 'DISCREPANCIES', 'CLOSED', 'CANCELLED'];

export function TransferTabs({ active, counts, hrefFor }: { active: TransferTab; counts: Record<TransferTab, number>; hrefFor: (tab: TransferTab) => string }) {
  return (
    <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
      {ORDER.map((tab) => {
        const selected = tab === active;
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
            <span className={cn('tabular-nums', selected ? 'text-background/70' : 'text-muted')}>{formatNumber(counts[tab] ?? 0)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
