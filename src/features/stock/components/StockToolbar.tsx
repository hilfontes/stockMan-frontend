'use client';

import { Filter, Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface Option {
  id: string;
  name: string;
}

interface StockToolbarProps {
  categories: Option[];
  stockPoints: Option[];
  /** Mostra filtros de período/valor (lista de stock) — no dashboard só pesquisa + painel. */
  extended?: boolean;
}

const VALUE_RANGES = [
  { label: 'Qualquer valor', min: '', max: '' },
  { label: 'Até 100 000', min: '', max: '100000' },
  { label: '100 000 – 1 000 000', min: '100000', max: '1000000' },
  { label: 'Mais de 1 000 000', min: '1000000', max: '' },
];

const FILTER_KEYS = ['categoryId', 'stockPointId', 'tracksExpiry', 'status', 'from', 'to', 'minValue', 'maxValue'];

/** Barra de ferramentas da lista: pesquisa, período, valor, estado e painel "Filtros" (UC-S06 5). */
export function StockToolbar({ categories, stockPoints, extended = true }: StockToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [panelOpen, setPanelOpen] = useState(false);

  const apply = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    startTransition(() => router.push(`${pathname}?${next.toString()}`));
  };

  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('search');
    apply({ search: typeof value === 'string' ? value.trim() : null });
  };

  const activeFilters = FILTER_KEYS.filter((key) => params.get(key)).length;
  const currentRange =
    VALUE_RANGES.findIndex((r) => r.min === (params.get('minValue') ?? '') && r.max === (params.get('maxValue') ?? '')) ?? 0;

  return (
    <div className={cn('flex flex-wrap items-center gap-2', pending && 'opacity-70')}>
      <form onSubmit={onSearch} role="search" className="relative min-w-56 flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <label htmlFor="stock-search" className="sr-only">
          Pesquisar por nome, SKU ou código de barras
        </label>
        <Input
          id="stock-search"
          key={params.get('search') ?? ''}
          name="search"
          type="search"
          defaultValue={params.get('search') ?? ''}
          placeholder="Pesquisar produtos"
          className="pl-9"
        />
      </form>

      {extended && (
        <>
          <div className="flex items-center gap-1">
            <label htmlFor="from" className="sr-only">
              Último movimento desde
            </label>
            <Input
              id="from"
              type="date"
              className="w-38"
              value={params.get('from') ?? ''}
              onChange={(e) => apply({ from: e.target.value || null })}
            />
            <span className="text-muted">–</span>
            <label htmlFor="to" className="sr-only">
              Último movimento até
            </label>
            <Input id="to" type="date" className="w-38" value={params.get('to') ?? ''} onChange={(e) => apply({ to: e.target.value || null })} />
          </div>
          <label htmlFor="value-range" className="sr-only">
            Valor em stock
          </label>
          <Select
            id="value-range"
            className="w-auto"
            value={String(Math.max(0, currentRange))}
            onChange={(e) => {
              const range = VALUE_RANGES[Number(e.target.value)] ?? VALUE_RANGES[0]!;
              apply({ minValue: range.min || null, maxValue: range.max || null });
            }}
          >
            {VALUE_RANGES.map((range, index) => (
              <option key={range.label} value={index}>
                {index === 0 ? 'Valor' : range.label}
              </option>
            ))}
          </Select>
          <label htmlFor="product-status" className="sr-only">
            Estado do produto
          </label>
          <Select
            id="product-status"
            className="w-auto"
            value={params.get('status') ?? ''}
            onChange={(e) => apply({ status: e.target.value || null })}
          >
            <option value="">Estado</option>
            <option value="ACTIVE">Produto ativo</option>
            <option value="INACTIVE">Produto inativo</option>
          </Select>
        </>
      )}

      <Button variant="secondary" onClick={() => setPanelOpen(true)}>
        <Filter aria-hidden /> Filtros
        {activeFilters > 0 && (
          <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{activeFilters}</span>
        )}
      </Button>
      {activeFilters > 0 && (
        <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))}>
          <X aria-hidden /> Limpar filtros
        </Button>
      )}

      <Dialog open={panelOpen} onClose={() => setPanelOpen(false)} title="Filtros" description="Refine a lista de produtos.">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const value = (key: string) => {
              const v = data.get(key);
              return typeof v === 'string' && v ? v : null;
            };
            apply({ categoryId: value('categoryId'), stockPointId: value('stockPointId'), tracksExpiry: value('tracksExpiry') });
            setPanelOpen(false);
          }}
        >
          <Field label="Categoria" htmlFor="f-category">
            <Select id="f-category" name="categoryId" defaultValue={params.get('categoryId') ?? ''}>
              <option value="">Todas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ponto de Stock" htmlFor="f-point">
            <Select id="f-point" name="stockPointId" defaultValue={params.get('stockPointId') ?? ''}>
              <option value="">Todos do contexto ativo</option>
              {stockPoints.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Controla validade" htmlFor="f-expiry">
            <Select id="f-expiry" name="tracksExpiry" defaultValue={params.get('tracksExpiry') ?? ''}>
              <option value="">Indiferente</option>
              <option value="true">Sim</option>
              <option value="false">Não</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setPanelOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">Aplicar</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
