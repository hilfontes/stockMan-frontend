'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { TYPE_LABEL } from '../labels';
import type { InventoryType } from '../types';

const FILTER_KEYS = ['search', 'type', 'ponto', 'from', 'to'];

export interface PointGroup {
  label: string;
  points: { id: string; name: string }[];
}

/** UC-S08 — filtros da lista (ponto, tipo, pesquisa e período) refletidos no URL. */
export function InventoryFilters({ pointGroups }: { pointGroups: PointGroup[] }) {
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
        <label htmlFor="inv-search" className="sr-only">
          Pesquisar inventários
        </label>
        <Input id="inv-search" name="search" type="search" defaultValue={params.get('search') ?? ''} placeholder="Nº do inventário ou descrição" className="pl-9" />
      </form>
      <div>
        <label htmlFor="inv-point" className="sr-only">
          Ponto de stock
        </label>
        <Select id="inv-point" className="w-auto max-w-60" value={params.get('ponto') ?? ''} onChange={(e) => apply({ ponto: e.target.value })}>
          <option value="">Todos os pontos</option>
          {pointGroups.map((g) => (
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
        <label htmlFor="inv-type" className="sr-only">
          Tipo
        </label>
        <Select id="inv-type" className="w-auto" value={params.get('type') ?? ''} onChange={(e) => apply({ type: e.target.value })}>
          <option value="">Todos os tipos</option>
          {(Object.keys(TYPE_LABEL) as InventoryType[]).map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex items-center gap-1">
        <label htmlFor="inv-from" className="sr-only">
          Data prevista desde
        </label>
        <Input id="inv-from" type="date" className="w-auto" value={params.get('from') ?? ''} onChange={(e) => apply({ from: e.target.value })} />
        <span className="text-sm text-muted">a</span>
        <label htmlFor="inv-to" className="sr-only">
          Data prevista até
        </label>
        <Input id="inv-to" type="date" className="w-auto" value={params.get('to') ?? ''} onChange={(e) => apply({ to: e.target.value })} />
      </div>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])))}>
          <X aria-hidden /> Limpar
        </Button>
      )}
    </div>
  );
}
