'use client';

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { TH } from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface SortableHeaderProps {
  field: string;
  label: string;
  className?: string;
}

/** Cabeçalho de coluna ordenável (UC-S06 ponto 8); o estado fica no URL. */
export function SortableHeader({ field, label, className }: SortableHeaderProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const active = params.get('sort') === field;
  const order = active && params.get('order') === 'asc' ? 'desc' : 'asc';

  const next = new URLSearchParams(params.toString());
  next.set('sort', field);
  next.set('order', order);
  next.delete('page');

  const Icon = !active ? ArrowUpDown : params.get('order') === 'desc' ? ArrowDown : ArrowUp;
  return (
    <TH className={className} aria-sort={active ? (params.get('order') === 'desc' ? 'descending' : 'ascending') : 'none'}>
      <Link href={`${pathname}?${next.toString()}`} className={cn('inline-flex items-center gap-1 hover:text-foreground', active && 'text-foreground')}>
        {label}
        <Icon className="size-3.5" aria-hidden />
      </Link>
    </TH>
  );
}
