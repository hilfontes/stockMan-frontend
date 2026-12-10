import { CheckCheck, FilePen, HandCoins, PackageOpen, Truck } from 'lucide-react';
import Link from 'next/link';
import { cn, formatMoney, formatNumber } from '@/lib/utils';
import type { SupplierReturnKpis as Kpis, SupplierReturnTab } from '../types';

interface Item {
  label: string;
  value: string;
  hint?: string;
  icon: typeof Truck;
  tone: string;
  tab?: SupplierReturnTab;
}

/** Indicadores da devolução a fornecedor (os de estado filtram a lista). */
export function SupplierReturnKpis({ kpis, currency, active, hrefFor }: { kpis: Kpis; currency: string; active: SupplierReturnTab; hrefFor: (tab: SupplierReturnTab) => string }) {
  const items: Item[] = [
    { label: 'Rascunhos', value: formatNumber(kpis.drafts), icon: FilePen, tone: 'text-muted', tab: 'DRAFT' },
    { label: 'Por Aprovar', value: formatNumber(kpis.toApprove), icon: CheckCheck, tone: 'text-status-watch', tab: 'PENDING_APPROVAL' },
    { label: 'Por Expedir', value: formatNumber(kpis.toShip), icon: PackageOpen, tone: 'text-link', tab: 'APPROVED' },
    { label: 'Sem Resolução', value: formatNumber(kpis.awaitingResolution), hint: 'Expedidas sem resposta do fornecedor', icon: HandCoins, tone: 'text-status-low' },
    {
      label: 'Expedidas no Mês',
      value: formatNumber(kpis.shippedThisMonth),
      hint: formatMoney(kpis.valueThisMonth, currency),
      icon: Truck,
      tone: 'text-status-ok',
      tab: 'SHIPPED',
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      {items.map((k) => {
        const selected = !!k.tab && active === k.tab;
        const content = (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted">{k.label}</span>
              <k.icon className={cn('size-4', k.tone)} aria-hidden />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{k.value}</p>
            {k.hint && <p className="mt-0.5 text-xs text-muted">{k.hint}</p>}
          </>
        );
        const className = cn(
          'rounded-xl border bg-surface p-4 shadow-card transition-colors',
          selected ? 'border-primary ring-1 ring-primary' : 'border-border',
          k.tab && 'hover:bg-surface-muted/60',
        );
        return k.tab ? (
          <Link key={k.label} href={hrefFor(selected ? 'ALL' : k.tab)} aria-current={selected ? 'true' : undefined} className={className}>
            {content}
          </Link>
        ) : (
          <div key={k.label} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
