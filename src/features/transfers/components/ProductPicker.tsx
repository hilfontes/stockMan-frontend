'use client';

import { Loader2, ScanBarcode, Search } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { searchCatalogProducts, type CatalogProduct } from '../actions/transfer-actions';

interface ProductPickerProps {
  onPick: (product: CatalogProduct) => void;
  placeholder?: string;
  disabled?: boolean;
  label?: string;
}

/** Pesquisa no catálogo por nome, SKU ou código de barras (Enter com leitor). */
export function ProductPicker({ onPick, placeholder = 'Pesquisar por nome, SKU ou ler o código de barras (Enter)', disabled, label = 'Adicionar produto' }: ProductPickerProps) {
  const id = useId();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<CatalogProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef(0);

  const onSearch = (value: string) => {
    setSearch(value);
    if (timer.current) clearTimeout(timer.current);
    const term = value.trim();
    const ticket = ++request.current;
    if (term.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(() => {
      void searchCatalogProducts(term).then((rows) => {
        if (ticket !== request.current) return;
        setResults(rows.slice(0, 8));
        setSearching(false);
      });
    }, 250);
  };

  const pick = (p: CatalogProduct) => {
    onPick(p);
    onSearch('');
    inputRef.current?.focus();
  };

  return (
    <div className="relative max-w-xl">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <label htmlFor={`${id}-search`} className="sr-only">
        {label}
      </label>
      <Input
        id={`${id}-search`}
        ref={inputRef}
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        onKeyDown={async (e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          const term = search.trim();
          if (term.length < 2) return;
          const rows = results.length ? results : await searchCatalogProducts(term);
          const exact = rows.find((r) => r.sku.toLowerCase() === term.toLowerCase());
          const chosen = exact ?? (rows.length === 1 ? rows[0] : undefined);
          if (chosen) pick(chosen);
        }}
        disabled={disabled}
        placeholder={placeholder}
        className="pr-9 pl-9"
        autoComplete="off"
        role="combobox"
        aria-expanded={results.length > 0}
        aria-controls={`${id}-results`}
      />
      {searching ? (
        <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted" aria-hidden />
      ) : (
        <ScanBarcode className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
      )}
      {results.length > 0 && (
        <ul id={`${id}-results`} role="listbox" className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
          {results.map((r) => (
            <li key={r.id} role="option" aria-selected={false}>
              <button type="button" onClick={() => pick(r)} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-surface-muted">
                <span>
                  <span className="font-medium">{r.name}</span> <span className="font-mono text-xs text-muted">{r.sku}</span>
                </span>
                <span className="text-xs text-muted">{r.unitCode}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!searching && search.trim().length >= 2 && results.length === 0 && <p className="mt-1 text-xs text-muted">Nenhum produto ativo encontrado.</p>}
    </div>
  );
}
