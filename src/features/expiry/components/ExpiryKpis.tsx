import { CalendarClock, CalendarX2, Coins, Hourglass } from 'lucide-react';
import Link from 'next/link';
import { cn, formatMoney, formatNumber } from '@/lib/utils';
import type { ExpiryKpis as Kpis, ExpiryTab } from '../types';

/** UC-S11 Validades — indicadores (clicáveis: abrem o separador correspondente). */
export function ExpiryKpis({ kpis, currency, hrefFor }: { kpis: Kpis; currency: string; hrefFor: (tab: ExpiryTab) => string }) {
  const items = [
    { tab: 'EXPIRED' as const, label: 'Lotes expirados', value: formatNumber(kpis.expired.count), detail: formatMoney(kpis.expired.value, currency), icon: CalendarX2, tone: 'text-status-out' },
    {
      tab: 'EXPIRING_7' as const,
      label: 'A expirar em 7 dias',
      value: formatNumber(kpis.expiring7.count),
      detail: formatMoney(kpis.expiring7.value, currency),
      icon: Hourglass,
      tone: 'text-status-expiring',
    },
    {
      tab: 'EXPIRING_30' as const,
      label: 'A expirar em 30 dias',
      value: formatNumber(kpis.expiring30.count),
      detail: formatMoney(kpis.expiring30.value, currency),
      icon: CalendarClock,
      tone: 'text-status-low',
    },
    { tab: 'ALL' as const, label: 'Valor em risco', value: formatMoney(kpis.valueAtRisk, currency), detail: 'Expirados + a expirar em 30 dias', icon: Coins, tone: 'text-status-watch' },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {items.map(({ tab, label, value, detail, icon: Icon, tone }) => (
        <Link key={label} href={hrefFor(tab)} className="rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:bg-surface-muted/60">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted">{label}</span>
            <Icon className={cn('size-4', tone)} aria-hidden />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
          <p className="text-sm text-muted tabular-nums">{detail}</p>
        </Link>
      ))}
    </div>
  );
}
