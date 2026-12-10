'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { buttonVariants } from './button';

const PAGE_SIZES = [10, 25, 50, 100];

interface PaginationProps {
  total: number;
  page: number;
  pageSize: number;
}

function pageWindow(current: number, last: number): (number | 'gap')[] {
  const pages = new Set([1, last, current - 1, current, current + 1].filter((p) => p >= 1 && p <= last));
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | 'gap')[] = [];
  sorted.forEach((p, i) => {
    const previous = sorted[i - 1];
    if (previous !== undefined && p - previous > 1) result.push('gap');
    result.push(p);
  });
  return result;
}

/** Rodapé "Resultados 1–10 de 45", linhas por página e paginação (UC-S06 ponto 7). */
export function Pagination({ total, page, pageSize }: PaginationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const last = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  const hrefFor = (target: number, size = pageSize) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(target));
    params.set('pageSize', String(size));
    return `${pathname}?${params.toString()}`;
  };

  return (
    <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
      <div className="flex items-center gap-3 text-muted">
        <span>
          Resultados {from}–{to} de {total}
        </span>
        <label className="sr-only" htmlFor="page-size">
          Linhas por página
        </label>
        <select
          id="page-size"
          value={pageSize}
          onChange={(event) => router.push(hrefFor(1, Number(event.target.value)))}
          className="h-8 rounded-lg border border-border bg-surface px-2 text-foreground"
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-1">
        <Link
          href={hrefFor(Math.max(1, page - 1))}
          aria-disabled={page <= 1}
          className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), page <= 1 && 'pointer-events-none opacity-50')}
        >
          <ArrowLeft aria-hidden /> Anterior
        </Link>
        {pageWindow(page, last).map((item, index) =>
          item === 'gap' ? (
            <span key={`gap-${index}`} className="px-2 text-muted">
              …
            </span>
          ) : (
            <Link
              key={item}
              href={hrefFor(item)}
              aria-current={item === page ? 'page' : undefined}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'sm' }),
                'min-w-8 px-2',
                item === page && 'border-primary text-link ring-1 ring-primary',
              )}
            >
              {item}
            </Link>
          ),
        )}
        <Link
          href={hrefFor(Math.min(last, page + 1))}
          aria-disabled={page >= last}
          className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), page >= last && 'pointer-events-none opacity-50')}
        >
          Seguinte <ArrowRight aria-hidden />
        </Link>
      </div>
    </nav>
  );
}
