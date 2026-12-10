import Link from 'next/link';
import { cn, formatNumber } from '@/lib/utils';
import { STATUS_LABEL, STATUS_ORDER, TAB_LABEL } from '../labels';
import type { RequisitionStatus, RequisitionTab } from '../types';

const TABS: RequisitionTab[] = ['MINE', 'TO_FULFIL', 'ALL'];

/** Separadores por lado (requisitante / fornecedor) e chips de estado com contagens. */
export function RequisitionTabs({
  tab,
  status,
  counts,
  tabHref,
  statusHref,
}: {
  tab: RequisitionTab;
  status?: RequisitionStatus;
  counts: Record<RequisitionStatus | 'ALL', number>;
  tabHref: (tab: RequisitionTab) => string;
  statusHref: (status: RequisitionStatus | null) => string;
}) {
  const chip = (selected: boolean) =>
    cn(
      'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
      selected ? 'border-foreground bg-foreground text-background' : 'border-border bg-surface text-foreground hover:bg-surface-muted',
    );
  return (
    <div className="space-y-3">
      <nav aria-label="Lado da requisição" className="flex gap-1 border-b border-border">
        {TABS.map((t) => {
          const selected = t === tab;
          return (
            <Link
              key={t}
              href={tabHref(t)}
              aria-current={selected ? 'page' : undefined}
              className={cn(
                '-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                selected ? 'border-primary text-foreground' : 'border-transparent text-muted hover:text-foreground',
              )}
            >
              {TAB_LABEL[t]}
            </Link>
          );
        })}
      </nav>
      <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
        <Link href={statusHref(null)} aria-current={!status ? 'page' : undefined} className={chip(!status)}>
          Todos os estados
          <span className={cn('tabular-nums', !status ? 'text-background/70' : 'text-muted')}>{formatNumber(counts.ALL ?? 0)}</span>
        </Link>
        {STATUS_ORDER.map((s) => {
          const selected = s === status;
          return (
            <Link key={s} href={statusHref(s)} aria-current={selected ? 'page' : undefined} className={chip(selected)}>
              {STATUS_LABEL[s]}
              <span className={cn('tabular-nums', selected ? 'text-background/70' : 'text-muted')}>{formatNumber(counts[s] ?? 0)}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
