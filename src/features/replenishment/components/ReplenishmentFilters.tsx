'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ALERT_STATUS_LABEL, LEVEL_LABEL } from '../labels';
import type { AlertLevel, AlertStatus } from '../types';

interface ReplenishmentFiltersProps {
  categories: { id: string; name: string }[];
  points: { id: string; name: string; group: string }[];
}

const FILTER_KEYS = ['search', 'status', 'level', 'categoryId', 'ponto'];

/** Filtros da Reposição refletidos no URL. */
export function ReplenishmentFilters({ categories, points }: ReplenishmentFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const hasFilters = FILTER_KEYS.some((k) => params.get(k));
  const groups = [...new Set(points.map((p) => p.group))];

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
        <label htmlFor="rp-search" className="sr-only">
          Pesquisar produto ou ponto
        </label>
        <Input id="rp-search" name="search" type="search" defaultValue={params.get('search') ?? ''} placeholder="Produto, SKU ou ponto" className="pl-9" />
      </form>
      {points.length > 1 && (
        <div>
          <label htmlFor="rp-ponto" className="sr-only">
            Ponto de stock
          </label>
          <Select id="rp-ponto" className="w-auto max-w-56" value={params.get('ponto') ?? ''} onChange={(e) => apply({ ponto: e.target.value })}>
            <option value="">Todos os pontos</option>
            {groups.map((g) => (
              <optgroup key={g} label={g}>
                {points
                  .filter((p) => p.group === g)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </Select>
        </div>
      )}
      <div>
        <label htmlFor="rp-level" className="sr-only">
          Nível
        </label>
        <Select id="rp-level" className="w-auto" value={params.get('level') ?? ''} onChange={(e) => apply({ level: e.target.value })}>
          <option value="">Baixo e sem stock</option>
          {(Object.keys(LEVEL_LABEL) as AlertLevel[]).map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABEL[l]}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="rp-status" className="sr-only">
          Estado do alerta
        </label>
        <Select id="rp-status" className="w-auto" value={params.get('status') ?? ''} onChange={(e) => apply({ status: e.target.value })}>
          <option value="">Qualquer estado</option>
          {(Object.keys(ALERT_STATUS_LABEL) as AlertStatus[]).map((s) => (
            <option key={s} value={s}>
              {ALERT_STATUS_LABEL[s]}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="rp-category" className="sr-only">
          Categoria
        </label>
        <Select id="rp-category" className="w-auto max-w-56" value={params.get('categoryId') ?? ''} onChange={(e) => apply({ categoryId: e.target.value })}>
          <option value="">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])))}>
          <X aria-hidden /> Limpar
        </Button>
      )}
    </div>
  );
}
