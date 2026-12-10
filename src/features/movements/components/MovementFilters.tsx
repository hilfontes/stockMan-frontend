'use client';

import { FileSearch, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import type { Category } from '@/features/categories/types';
import { cn } from '@/lib/utils';
import { MOVEMENT_TYPE_LABELS, MOVEMENT_TYPES, type MovementType } from '../types';

interface Option {
  id: string;
  name: string;
}

interface MovementFiltersProps {
  /** Período efetivo (mostrado mesmo quando o URL não o indica). */
  from: string;
  to: string;
  types: MovementType[];
  stockPoints: Option[];
  categories: Category[];
  /** Filtros que chegam por link (ex.: ficha de stock) e se mostram como etiquetas removíveis. */
  product: { id: string; label: string } | null;
  user: { id: string; label: string } | null;
}

const FILTER_KEYS = ['from', 'to', 'stockPointId', 'productId', 'categoryId', 'type', 'direction', 'document', 'userId'];

/** UC-S10 — Barra de filtros dos movimentos (estado no URL). */
export function MovementFilters({ from, to, types, stockPoints, categories, product, user }: MovementFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const apply = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    const query = next.toString();
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname));
  };

  const onDocumentSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('document');
    apply({ document: typeof value === 'string' ? value.trim() : null });
  };

  const hasFilters = FILTER_KEYS.some((key) => params.get(key));
  const topLevel = categories.filter((c) => !c.parentId);
  // Tipos já validados no servidor (vários tipos chegam por link, separados por vírgula).
  const type = types.join(',');
  const knownType = types.length <= 1;

  return (
    <div className={cn('space-y-3', pending && 'opacity-70')} aria-busy={pending}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <label htmlFor="mv-from" className="sr-only">
            Data inicial
          </label>
          <Input id="mv-from" type="date" className="w-38" value={from} max={to} onChange={(e) => apply({ from: e.target.value || null })} />
          <span className="text-muted" aria-hidden>
            –
          </span>
          <label htmlFor="mv-to" className="sr-only">
            Data final
          </label>
          <Input id="mv-to" type="date" className="w-38" value={to} min={from} onChange={(e) => apply({ to: e.target.value || null })} />
        </div>

        <label htmlFor="mv-point" className="sr-only">
          Ponto de Stock
        </label>
        <Select id="mv-point" className="w-auto max-w-56" value={params.get('stockPointId') ?? ''} onChange={(e) => apply({ stockPointId: e.target.value || null })}>
          <option value="">Todos os pontos do contexto</option>
          {stockPoints.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>

        <label htmlFor="mv-category" className="sr-only">
          Categoria
        </label>
        <Select id="mv-category" className="w-auto max-w-56" value={params.get('categoryId') ?? ''} onChange={(e) => apply({ categoryId: e.target.value || null })}>
          <option value="">Todas as categorias</option>
          {topLevel.map((c) => [
            <option key={c.id} value={c.id}>
              {c.name}
            </option>,
            ...categories
              .filter((child) => child.parentId === c.id)
              .map((child) => (
                <option key={child.id} value={child.id}>
                  {'  '}› {child.name}
                </option>
              )),
          ])}
        </Select>

        <label htmlFor="mv-type" className="sr-only">
          Tipo de movimento
        </label>
        <Select id="mv-type" className="w-auto" value={type} onChange={(e) => apply({ type: e.target.value || null })}>
          <option value="">Todos os tipos</option>
          {!knownType && <option value={type}>Vários tipos</option>}
          {MOVEMENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {MOVEMENT_TYPE_LABELS[t]}
            </option>
          ))}
        </Select>

        <label htmlFor="mv-direction" className="sr-only">
          Sentido
        </label>
        <Select id="mv-direction" className="w-auto" value={params.get('direction') ?? ''} onChange={(e) => apply({ direction: e.target.value || null })}>
          <option value="">Entradas e saídas</option>
          <option value="IN">Entrada</option>
          <option value="OUT">Saída</option>
        </Select>

        <form role="search" onSubmit={onDocumentSearch} className="relative min-w-48 flex-1 sm:max-w-60">
          <FileSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <label htmlFor="mv-document" className="sr-only">
            Número do documento
          </label>
          <Input
            id="mv-document"
            key={params.get('document') ?? ''}
            name="document"
            type="search"
            maxLength={60}
            defaultValue={params.get('document') ?? ''}
            placeholder="Nº do documento (REM-…, REC-…)"
            className="pl-9"
          />
        </form>
      </div>

      {(product || user || hasFilters) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {product && <FilterChip label="Produto" value={product.label} onRemove={() => apply({ productId: null })} />}
          {user && <FilterChip label="Utilizador" value={user.label} onRemove={() => apply({ userId: null })} />}
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))}>
              <X aria-hidden /> Limpar filtros
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function FilterChip({ label, value, onRemove }: { label: string; value: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-soft py-0.5 pr-1 pl-3 text-xs text-link">
      <span className="text-muted">{label}:</span>
      <span className="max-w-64 truncate font-medium">{value}</span>
      <button
        type="button"
        onClick={onRemove}
        className="rounded-full p-0.5 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
        aria-label={`Remover filtro ${label.toLowerCase()}: ${value}`}
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </span>
  );
}
