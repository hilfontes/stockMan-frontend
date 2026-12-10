'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { DIRECTION_SHORT, REASON_LABEL, REASONS } from '../labels';
import type { AdjustmentPoint } from '../types';
import { groupPointsByUnit } from './point-groups';

const FILTER_KEYS = ['search', 'pointId', 'direction', 'reason', 'from', 'to'];

/** UC-S09 — filtros da lista refletidos no URL (ponto, tipo, motivo, período, nº). */
export function AdjustmentFilters({ points }: { points: AdjustmentPoint[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const hasFilters = FILTER_KEYS.some((k) => params.get(k));

  const apply = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    startTransition(() => router.push(`${pathname}?${next.toString()}`));
  };

  return (
    <div className={cn('flex flex-wrap items-center gap-2', pending && 'opacity-70')}>
      <form
        role="search"
        className="relative min-w-56 flex-1 sm:max-w-xs"
        onSubmit={(e) => {
          e.preventDefault();
          apply({ search: String(new FormData(e.currentTarget).get('search') ?? '').trim() });
        }}
      >
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <label htmlFor="af-search" className="sr-only">
          Pesquisar ajustes
        </label>
        <Input id="af-search" name="search" type="search" defaultValue={params.get('search') ?? ''} placeholder="Nº do ajuste, produto ou lote" className="pl-9" />
      </form>
      <div>
        <label htmlFor="af-point" className="sr-only">
          Ponto de stock
        </label>
        <Select id="af-point" className="w-auto max-w-56" value={params.get('pointId') ?? ''} onChange={(e) => apply({ pointId: e.target.value })}>
          <option value="">Todos os pontos</option>
          {groupPointsByUnit(points).map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.points.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="af-direction" className="sr-only">
          Tipo
        </label>
        <Select id="af-direction" className="w-auto" value={params.get('direction') ?? ''} onChange={(e) => apply({ direction: e.target.value })}>
          <option value="">Saídas e entradas</option>
          <option value="OUT">{DIRECTION_SHORT.OUT}s</option>
          <option value="IN">{DIRECTION_SHORT.IN}s</option>
        </Select>
      </div>
      <div>
        <label htmlFor="af-reason" className="sr-only">
          Motivo
        </label>
        <Select id="af-reason" className="w-auto" value={params.get('reason') ?? ''} onChange={(e) => apply({ reason: e.target.value })}>
          <option value="">Todos os motivos</option>
          {REASONS.map((r) => (
            <option key={r} value={r}>
              {REASON_LABEL[r]}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex items-center gap-1">
        <label htmlFor="af-from" className="sr-only">
          Criados desde
        </label>
        <Input id="af-from" type="date" className="w-auto" value={params.get('from') ?? ''} onChange={(e) => apply({ from: e.target.value })} />
        <span className="text-sm text-muted">a</span>
        <label htmlFor="af-to" className="sr-only">
          Criados até
        </label>
        <Input id="af-to" type="date" className="w-auto" value={params.get('to') ?? ''} onChange={(e) => apply({ to: e.target.value })} />
      </div>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])))}>
          <X aria-hidden /> Limpar
        </Button>
      )}
    </div>
  );
}
