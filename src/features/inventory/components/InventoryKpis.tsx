import { CheckCircle2, ClipboardList, Hourglass, ScanLine } from 'lucide-react';
import Link from 'next/link';
import { cn, formatNumber } from '@/lib/utils';
import type { InventoryKpis as Kpis, InventoryTab } from '../types';

const ITEMS: { field: keyof Kpis; label: string; tab: InventoryTab | null; icon: typeof ScanLine; tone: string }[] = [
  { field: 'open', label: 'Inventários abertos', tab: null, icon: ClipboardList, tone: 'text-link' },
  { field: 'counting', label: 'Em contagem', tab: 'COUNTING', icon: ScanLine, tone: 'text-status-excess' },
  { field: 'pendingApproval', label: 'Aguardam aprovação', tab: 'PENDING_APPROVAL', icon: Hourglass, tone: 'text-status-low' },
  { field: 'regularizedThisMonth', label: 'Regularizados este mês', tab: 'REGULARIZED', icon: CheckCircle2, tone: 'text-status-ok' },
];

/** UC-S08 — indicadores da lista (clicáveis: filtram pelo estado). */
export function InventoryKpis({ kpis, active, hrefFor }: { kpis: Kpis; active: InventoryTab; hrefFor: (tab: InventoryTab | null) => string }) {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {ITEMS.map(({ field, label, tab, icon: Icon, tone }) => {
        const selected = tab !== null && active === tab;
        return (
          <Link
            key={field}
            href={hrefFor(selected ? null : tab)}
            aria-current={selected ? 'true' : undefined}
            className={cn(
              'rounded-xl border bg-surface p-4 shadow-card transition-colors hover:bg-surface-muted/60',
              selected ? 'border-primary ring-1 ring-primary' : 'border-border',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted">{label}</span>
              <Icon className={cn('size-4', tone)} aria-hidden />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(kpis[field])}</p>
          </Link>
        );
      })}
    </div>
  );
}
