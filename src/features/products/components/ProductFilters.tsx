'use client';

import { Search } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Input, Select } from '@/components/ui/input';
import type { Category } from '@/features/categories/types';
import { cn } from '@/lib/utils';

export function ProductFilters({ categories }: { categories: Category[] }) {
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
        <label htmlFor="product-search" className="sr-only">
          Pesquisar por nome, SKU ou código de barras
        </label>
        <Input id="product-search" name="search" type="search" defaultValue={params.get('search') ?? ''} placeholder="Nome, SKU ou código de barras" className="pl-9" />
      </form>
      <label htmlFor="product-category" className="sr-only">
        Categoria
      </label>
      <Select id="product-category" className="w-auto" value={params.get('categoryId') ?? ''} onChange={(e) => apply('categoryId', e.target.value)}>
        <option value="">Todas as categorias</option>
        {categories
          .filter((c) => !c.parentId)
          .map((c) => [
            <option key={c.id} value={c.id}>
              {c.name}
            </option>,
            ...categories
              .filter((child) => child.parentId === c.id)
              .map((child) => (
                <option key={child.id} value={child.id}>
                  {'  '}› {child.name}
                </option>
              )),
          ])}
      </Select>
      <label htmlFor="product-status-filter" className="sr-only">
        Estado
      </label>
      <Select id="product-status-filter" className="w-auto" value={params.get('status') ?? ''} onChange={(e) => apply('status', e.target.value)}>
        <option value="">Todos os estados</option>
        <option value="ACTIVE">Ativos</option>
        <option value="INACTIVE">Inativos</option>
      </Select>
    </div>
  );
}
