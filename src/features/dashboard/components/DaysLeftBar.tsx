import { cn } from '@/lib/utils';

/** UC-S07 6.4 — barra + valor; vermelho < 2 dias, âmbar 2–3, verde > 3. */
export function DaysLeftBar({ days }: { days: number | null }) {
  if (days === null) return <span className="text-muted">—</span>;
  const color = days < 2 ? 'bg-status-out' : days <= 3 ? 'bg-status-low' : 'bg-status-ok';
  const width = Math.min(100, Math.max(4, (days / 14) * 100));
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
        <div className={cn('h-full rounded-full', color)} style={{ width: `${width}%` }} />
      </div>
      <span className="w-14 text-right font-medium tabular-nums">{days.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} d</span>
    </div>
  );
}
