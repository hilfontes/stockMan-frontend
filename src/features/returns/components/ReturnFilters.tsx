'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface ReturnFilterSelect {
  name: string;
  label: string;
  options?: { value: string; label: string }[];
  groups?: { label: string; options: { value: string; label: string }[] }[];
}

interface ReturnFiltersProps {
  placeholder: string;
  selects: ReturnFilterSelect[];
}

/** Filtros das listas de devoluções refletidos no URL (pesquisa, seletores e datas). */
export function ReturnFilters({ placeholder, selects }: ReturnFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const keys = ['search', 'from', 'to', ...selects.map((s) => s.name)];
  const hasFilters = keys.some((k) => params.get(k));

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
        <label htmlFor="rf-search" className="sr-only">
          {placeholder}
        </label>
        <Input id="rf-search" name="search" type="search" defaultValue={params.get('search') ?? ''} placeholder={placeholder} className="pl-9" />
      </form>
      {selects.map((s) => (
        <div key={s.name}>
          <label htmlFor={`rf-${s.name}`} className="sr-only">
            {s.label}
          </label>
          <Select id={`rf-${s.name}`} className="w-auto max-w-56" value={params.get(s.name) ?? ''} onChange={(e) => apply({ [s.name]: e.target.value })}>
            <option value="">{s.label}</option>
            {s.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
            {s.groups?.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        </div>
      ))}
      <div className="flex items-center gap-1">
        <label htmlFor="rf-from" className="sr-only">
          Criadas desde
        </label>
        <Input id="rf-from" type="date" className="w-auto" value={params.get('from') ?? ''} onChange={(e) => apply({ from: e.target.value })} />
        <span className="text-sm text-muted">a</span>
        <label htmlFor="rf-to" className="sr-only">
          Criadas até
        </label>
        <Input id="rf-to" type="date" className="w-auto" value={params.get('to') ?? ''} onChange={(e) => apply({ to: e.target.value })} />
      </div>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(keys.map((k) => [k, ''])))}>
          <X aria-hidden /> Limpar
        </Button>
      )}
    </div>
  );
}
