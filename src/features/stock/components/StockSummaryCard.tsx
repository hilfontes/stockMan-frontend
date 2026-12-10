import Link from 'next/link';
import { Card } from '@/components/ui/card';
import type { StockCounts, StockTab } from '@/features/dashboard/types';
import { formatMoney, formatNumber } from '@/lib/utils';

interface StockSummaryCardProps {
  summary: StockCounts;
  currency: string;
  hrefFor: (tab: StockTab) => string;
}

/** Cartão de resumo: valor total + barra segmentada Em Stock / Baixo / Sem Stock (UC-S06 3). */
export function StockSummaryCard({ summary, currency, hrefFor }: StockSummaryCardProps) {
  const inStock = summary.all - summary.low - summary.out;
  const segments = [
    { key: 'ALL' as const, label: 'Em Stock', value: inStock, color: 'bg-status-ok', text: 'text-status-ok' },
    { key: 'LOW' as const, label: 'Stock Baixo', value: summary.low, color: 'bg-status-low', text: 'text-status-low' },
    { key: 'OUT' as const, label: 'Sem Stock', value: summary.out, color: 'bg-status-out', text: 'text-status-out' },
  ];
  const total = Math.max(1, summary.all);

  return (
    <Card className="grid gap-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div className="border-b border-border p-5 sm:border-r sm:border-b-0">
        <p className="text-sm text-muted">Valor Total do Stock</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{formatMoney(summary.totalValue, currency)}</p>
      </div>
      <div className="p-5">
        <p className="text-sm text-muted">
          <span className="mr-1.5 text-2xl font-semibold text-foreground tabular-nums">{formatNumber(summary.all)}</span>
          Produtos
        </p>
        <div className="mt-3 flex h-2 gap-1 overflow-hidden rounded-full" role="img" aria-label="Distribuição por estado">
          {segments.map((s) =>
            s.value > 0 ? (
              <Link
                key={s.label}
                href={hrefFor(s.key)}
                title={`${s.label}: ${s.value}`}
                className={`${s.color} rounded-full transition-opacity hover:opacity-80`}
                style={{ width: `${(s.value / total) * 100}%` }}
              />
            ) : null,
          )}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          {segments.map((s) => (
            <li key={s.label} className="flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${s.color}`} aria-hidden />
              {s.label}: <span className="font-medium text-foreground tabular-nums">{formatNumber(s.value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
