'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { TYPE_LABEL } from '../labels';
import type { TransferPointRef, TransferType } from '../types';

interface TransferFiltersProps {
  origins: TransferPointRef[];
  destinations: TransferPointRef[];
}

const FILTER_KEYS = ['search', 'direction', 'type', 'originStockPointId', 'destinationStockPointId', 'from', 'to'];

function groupByUnit(points: TransferPointRef[]) {
  const groups = new Map<string, { label: string; points: TransferPointRef[] }>();
  for (const p of points) {
    const group = groups.get(p.businessUnitId) ?? { label: `${p.businessUnitName} (${p.businessUnitCode})`, points: [] };
    group.points.push(p);
    groups.set(p.businessUnitId, group);
  }
  return [...groups.values()];
}

/** UC-T01 4 — filtros da lista refletidos no URL. */
export function TransferFilters({ origins, destinations }: TransferFiltersProps) {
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

  const select = (name: string, label: string, options: { value: string; label: string }[] | { label: string; points: TransferPointRef[] }[]) => (
    <div>
      <label htmlFor={`tf-${name}`} className="sr-only">
        {label}
      </label>
      <Select id={`tf-${name}`} className="w-auto max-w-56" value={params.get(name) ?? ''} onChange={(e) => apply({ [name]: e.target.value })}>
        <option value="">{label}</option>
        {options.map((o) =>
          'points' in o ? (
            <optgroup key={o.label} label={o.label}>
              {o.points.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ) : (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ),
        )}
      </Select>
    </div>
  );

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
        <label htmlFor="tf-search" className="sr-only">
          Pesquisar remessas
        </label>
        <Input
          id="tf-search"
          name="search"
          type="search"
          defaultValue={params.get('search') ?? ''}
          placeholder="Nº da remessa ou produto"
          className="pl-9"
        />
      </form>
      {select('direction', 'Enviadas e recebidas', [
        { value: 'SENT', label: 'Enviadas' },
        { value: 'RECEIVED', label: 'Recebidas' },
      ])}
      {select(
        'type',
        'Todos os tipos',
        (Object.keys(TYPE_LABEL) as TransferType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] })),
      )}
      {select('originStockPointId', 'Qualquer origem', groupByUnit(origins))}
      {select('destinationStockPointId', 'Qualquer destino', groupByUnit(destinations))}
      <div className="flex items-center gap-1">
        <label htmlFor="tf-from" className="sr-only">
          Criadas desde
        </label>
        <Input id="tf-from" type="date" className="w-auto" value={params.get('from') ?? ''} onChange={(e) => apply({ from: e.target.value })} />
        <span className="text-sm text-muted">a</span>
        <label htmlFor="tf-to" className="sr-only">
          Criadas até
        </label>
        <Input id="tf-to" type="date" className="w-auto" value={params.get('to') ?? ''} onChange={(e) => apply({ to: e.target.value })} />
      </div>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])))}>
          <X aria-hidden /> Limpar
        </Button>
      )}
    </div>
  );
}
