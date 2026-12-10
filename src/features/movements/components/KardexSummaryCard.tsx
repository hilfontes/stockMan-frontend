import { CircleAlert, CircleCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { formatQuantity } from '@/lib/utils';
import type { KardexSummary } from '../types';

interface KardexSummaryCardProps {
  kardex: KardexSummary;
  /** O período termina hoje: o saldo final deve coincidir com o stock físico atual. */
  endsToday: boolean;
  unitCode?: string;
}

/** UC-S10 4 — Saldo inicial, entradas, saídas e saldo final do período (um produto num ponto). */
export function KardexSummaryCard({ kardex, endsToday, unitCode }: KardexSummaryCardProps) {
  const coherent = kardex.closingBalance === kardex.currentBalance;
  const unit = unitCode ? ` ${unitCode}` : '';
  const items = [
    { label: 'Saldo inicial do período', value: formatQuantity(kardex.openingBalance), className: '' },
    { label: 'Entradas', value: `+${formatQuantity(kardex.totalIn)}`, className: 'text-status-ok' },
    { label: 'Saídas', value: `−${formatQuantity(kardex.totalOut)}`, className: 'text-status-out' },
    { label: 'Saldo final', value: formatQuantity(kardex.closingBalance), className: '' },
  ];

  return (
    <Card>
      <dl className="grid grid-cols-2 divide-border sm:grid-cols-4 sm:divide-x">
        {items.map((item) => (
          <div key={item.label} className="p-5">
            <dt className="text-sm text-muted">{item.label}</dt>
            <dd className={`mt-1 text-2xl font-semibold tracking-tight tabular-nums ${item.className}`}>
              {item.value}
              {unitCode && <span className="ml-1 text-sm font-normal text-muted">{unitCode}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-3 text-sm">
        {endsToday ? (
          coherent ? (
            <span className="inline-flex items-center gap-1.5 text-status-ok">
              <CircleCheck className="size-4" aria-hidden /> Coerente com o stock físico atual
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-status-out" role="alert">
              <CircleAlert className="size-4" aria-hidden /> Diferença face ao stock físico atual ({formatQuantity(kardex.currentBalance)}
              {unit}): {formatQuantity(kardex.closingBalance - kardex.currentBalance)}
            </span>
          )
        ) : (
          <span className="text-muted">
            Stock físico atual: <span className="font-medium text-foreground tabular-nums">{formatQuantity(kardex.currentBalance)}</span>
            {unit} · o período não termina hoje
          </span>
        )}
      </div>
    </Card>
  );
}
