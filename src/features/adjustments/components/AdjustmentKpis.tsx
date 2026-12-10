import { CheckCheck, CircleX, Hourglass } from 'lucide-react';
import Link from 'next/link';
import { cn, formatMoney, formatNumber } from '@/lib/utils';
import type { AdjustmentKpis as Kpis, AdjustmentTab } from '../types';

/** UC-S09 — indicadores (clicáveis: abrem o separador correspondente). */
export function AdjustmentKpis({ kpis, currency, hrefFor }: { kpis: Kpis; currency: string; hrefFor: (tab: AdjustmentTab) => string }) {
  const items = [
    {
      tab: 'SUBMITTED' as const,
      label: 'Por aprovar',
      value: formatNumber(kpis.pending.count),
      detail: formatMoney(kpis.pending.value, currency),
      icon: Hourglass,
      tone: 'text-status-watch',
    },
    {
      tab: 'APPROVED' as const,
      label: 'Aprovados este mês',
      value: formatNumber(kpis.approvedThisMonth.count),
      detail: formatMoney(kpis.approvedThisMonth.value, currency),
      icon: CheckCheck,
      tone: 'text-status-ok',
    },
    {
      tab: 'REJECTED' as const,
      label: 'Rejeitados este mês',
      value: formatNumber(kpis.rejectedThisMonth),
      detail: null,
      icon: CircleX,
      tone: 'text-status-out',
    },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map(({ tab, label, value, detail, icon: Icon, tone }) => (
        <Link key={tab} href={hrefFor(tab)} className="rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:bg-surface-muted/60">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted">{label}</span>
            <Icon className={cn('size-4', tone)} aria-hidden />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
          {detail && <p className="text-sm text-muted tabular-nums">{detail}</p>}
        </Link>
      ))}
    </div>
  );
}
