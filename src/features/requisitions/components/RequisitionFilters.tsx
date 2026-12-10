'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { RequisitionPointRef } from '../types';

const FILTER_KEYS = ['search', 'priority', 'requestingStockPointId', 'supplyingStockPointId'];

function groupByUnit(points: RequisitionPointRef[]) {
  const groups = new Map<string, { label: string; points: RequisitionPointRef[] }>();
  for (const p of points) {
    const group = groups.get(p.businessUnitId) ?? { label: `${p.businessUnitName} (${p.businessUnitCode})`, points: [] };
    group.points.push(p);
    groups.set(p.businessUnitId, group);
  }
  return [...groups.values()];
}

/** UC-T09 — filtros da lista refletidos no URL. */
export function RequisitionFilters({ requesting, supplying }: { requesting: RequisitionPointRef[]; supplying: RequisitionPointRef[] }) {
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

  const pointSelect = (name: string, label: string, points: RequisitionPointRef[]) => (
    <div>
      <label htmlFor={`rf-${name}`} className="sr-only">
        {label}
      </label>
      <Select id={`rf-${name}`} className="w-auto max-w-56" value={params.get(name) ?? ''} onChange={(e) => apply({ [name]: e.target.value })}>
        <option value="">{label}</option>
        {groupByUnit(points).map((g) => (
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
        <label htmlFor="rf-search" className="sr-only">
          Pesquisar requisições
        </label>
        <Input id="rf-search" name="search" type="search" defaultValue={params.get('search') ?? ''} placeholder="Nº da requisição ou produto" className="pl-9" />
      </form>
      <div>
        <label htmlFor="rf-priority" className="sr-only">
          Prioridade
        </label>
        <Select id="rf-priority" className="w-auto" value={params.get('priority') ?? ''} onChange={(e) => apply({ priority: e.target.value })}>
          <option value="">Qualquer prioridade</option>
          <option value="URGENT">Urgente</option>
          <option value="NORMAL">Normal</option>
        </Select>
      </div>
      {pointSelect('requestingStockPointId', 'Qualquer requisitante', requesting)}
      {pointSelect('supplyingStockPointId', 'Qualquer fornecedor', supplying)}
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])))}>
          <X aria-hidden /> Limpar
        </Button>
      )}
    </div>
  );
}
