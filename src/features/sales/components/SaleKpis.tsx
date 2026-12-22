import { CalendarDays, CircleX, Receipt } from 'lucide-react';
import { cn, formatMoney, formatNumber } from '@/lib/utils';
import type { SaleKpis as Kpis } from '../types';

/** UC-S16 — indicadores das vendas (hoje, mês, anuladas). */
export function SaleKpis({ kpis, currency }: { kpis: Kpis; currency: string }) {
  const items = [
    { label: 'Vendas de hoje', value: formatNumber(kpis.today.count), detail: formatMoney(kpis.today.total, currency), icon: Receipt, tone: 'text-status-ok' },
    {
      label: 'Vendas deste mês',
      value: formatNumber(kpis.month.count),
      detail: `${formatMoney(kpis.month.total, currency)} · IVA ${formatMoney(kpis.month.tax, currency)}`,
      icon: CalendarDays,
      tone: 'text-link',
    },
    { label: 'Anuladas este mês', value: formatNumber(kpis.cancelledThisMonth), detail: null, icon: CircleX, tone: 'text-status-out' },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map(({ label, value, detail, icon: Icon, tone }) => (
        <div key={label} className="rounded-xl border border-border bg-surface p-4 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted">{label}</span>
            <Icon className={cn('size-4', tone)} aria-hidden />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
          {detail && <p className="text-sm text-muted tabular-nums">{detail}</p>}
        </div>
      ))}
    </div>
  );
}
