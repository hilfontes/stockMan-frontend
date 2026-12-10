'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface PointGroup {
  label: string;
  points: { id: string; name: string }[];
}

const FILTER_KEYS = ['search', 'pointId', 'categoryId', 'onPromotion'];

/** UC-S11 Validades — filtros refletidos no URL (produto/lote, ponto, categoria, promoção). */
export function ExpiryFilters({ pointGroups, categories }: { pointGroups: PointGroup[]; categories: { id: string; name: string; parentId: string | null }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const hasFilters = FILTER_KEYS.some((k) => params.get(k));
  const roots = categories.filter((c) => !c.parentId);
  const children = (id: string) => categories.filter((c) => c.parentId === id);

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
        <label htmlFor="ef-search" className="sr-only">
          Pesquisar lotes
        </label>
        <Input id="ef-search" name="search" type="search" defaultValue={params.get('search') ?? ''} placeholder="Produto, SKU ou lote" className="pl-9" />
      </form>
      {pointGroups.some((g) => g.points.length > 0) && (
        <div>
          <label htmlFor="ef-point" className="sr-only">
            Ponto de stock
          </label>
          <Select id="ef-point" className="w-auto max-w-56" value={params.get('pointId') ?? ''} onChange={(e) => apply({ pointId: e.target.value })}>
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
      )}
      <div>
        <label htmlFor="ef-category" className="sr-only">
          Categoria
        </label>
        <Select id="ef-category" className="w-auto max-w-56" value={params.get('categoryId') ?? ''} onChange={(e) => apply({ categoryId: e.target.value })}>
          <option value="">Todas as categorias</option>
          {roots.map((c) => [
            <option key={c.id} value={c.id}>
              {c.name}
            </option>,
            ...children(c.id).map((s) => (
              <option key={s.id} value={s.id}>
                {'  '}
                {s.name}
              </option>
            )),
          ])}
        </Select>
      </div>
      <div>
        <label htmlFor="ef-promo" className="sr-only">
          Promoção
        </label>
        <Select id="ef-promo" className="w-auto" value={params.get('onPromotion') ?? ''} onChange={(e) => apply({ onPromotion: e.target.value })}>
          <option value="">Com e sem promoção</option>
          <option value="true">Em promoção</option>
          <option value="false">Sem promoção</option>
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
