import Link from 'next/link';
import type { DashboardResult, StockTab } from '../types';
import { cn, formatNumber } from '@/lib/utils';

interface KpiCardsProps {
  kpis: DashboardResult['kpis'];
  activeTab: StockTab;
  hrefFor: (tab: StockTab) => string;
}

/** UC-S07 3 — 4 cartões de indicadores; clicar aplica o filtro na tabela. */
export function KpiCards({ kpis, activeTab, hrefFor }: KpiCardsProps) {
  const cards = [
    { tab: 'LOW' as const, label: 'Stock Baixo', value: kpis.low, hint: 'abaixo do ponto de encomenda', accent: 'bg-status-low' },
    { tab: 'OUT' as const, label: 'Sem Stock', value: kpis.out, hint: 'prateleiras vazias neste momento', accent: 'bg-status-out' },
    { tab: 'EXCESS' as const, label: 'Excesso', value: kpis.excess, hint: 'mais de 45 dias de stock', accent: 'bg-status-excess' },
    { tab: 'EXPIRING' as const, label: 'A Expirar esta Semana', value: kpis.expiringLots, hint: 'lotes a escoar ou remarcar', accent: 'bg-status-expiring' },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Link
          key={card.tab}
          href={hrefFor(card.tab)}
          aria-current={activeTab === card.tab ? 'true' : undefined}
          className={cn(
            'group relative overflow-hidden rounded-xl border border-border bg-surface p-5 shadow-card transition-colors hover:border-primary/40',
            activeTab === card.tab && 'border-primary ring-1 ring-primary',
          )}
        >
          <span className={cn('absolute inset-y-0 left-0 w-1', card.accent)} aria-hidden />
          <p className="text-sm text-muted">{card.label}</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{formatNumber(card.value)}</p>
          <p className="mt-1 text-xs text-muted">{card.hint}</p>
        </Link>
      ))}
    </div>
  );
}
