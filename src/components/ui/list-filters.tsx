'use client';

import { Search } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { cn } from '@/lib/utils';
import { Input, Select } from './input';

export interface ListFilterSelect {
  name: string;
  label: string;
  options: { value: string; label: string }[];
}

/** Pesquisa + filtros simples refletidos no URL (listas de administração). */
export function ListFilters({ placeholder = 'Pesquisar', selects = [] }: { placeholder?: string; selects?: ListFilterSelect[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const apply = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    startTransition(() => router.push(`${pathname}?${next.toString()}`));
  };

  return (
    <div className={cn('flex flex-wrap gap-2', pending && 'opacity-70')}>
      <form
        role="search"
        className="relative min-w-56 flex-1 sm:max-w-xs"
        onSubmit={(e) => {
          e.preventDefault();
          apply('search', String(new FormData(e.currentTarget).get('search') ?? '').trim());
        }}
      >
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <label htmlFor="list-search" className="sr-only">
          {placeholder}
        </label>
        <Input id="list-search" name="search" type="search" defaultValue={params.get('search') ?? ''} placeholder={placeholder} className="pl-9" />
      </form>
      {selects.map((select) => (
        <div key={select.name}>
          <label htmlFor={`filter-${select.name}`} className="sr-only">
            {select.label}
          </label>
          <Select id={`filter-${select.name}`} className="w-auto" value={params.get(select.name) ?? ''} onChange={(e) => apply(select.name, e.target.value)}>
            <option value="">{select.label}</option>
            {select.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      ))}
    </div>
  );
}
