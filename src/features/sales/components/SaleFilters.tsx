'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { PAYMENT_LABEL, PAYMENT_METHODS, SALE_STATUS_LABEL } from '../labels';
import type { SalePoint } from '../types';

const FILTER_KEYS = ['search', 'pointId', 'estado', 'pagamento', 'from', 'to'];

/** UC-S16 — filtros da lista de vendas refletidos no URL. */
export function SaleFilters({ points }: { points: SalePoint[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const hasFilters = FILTER_KEYS.some((k) => params.get(k));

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
        <label htmlFor="sf-search" className="sr-only">
          Pesquisar vendas
        </label>
        <Input id="sf-search" name="search" type="search" defaultValue={params.get('search') ?? ''} placeholder="Nº da venda, cliente, NIF ou fatura" className="pl-9" />
      </form>
      {points.length > 1 && (
        <div>
          <label htmlFor="sf-point" className="sr-only">
            Ponto de venda
          </label>
          <Select id="sf-point" className="w-auto max-w-56" value={params.get('pointId') ?? ''} onChange={(e) => apply({ pointId: e.target.value })}>
            <option value="">Todos os pontos</option>
            {points.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
      )}
      <div>
        <label htmlFor="sf-status" className="sr-only">
          Estado
        </label>
        <Select id="sf-status" className="w-auto" value={params.get('estado') ?? ''} onChange={(e) => apply({ estado: e.target.value })}>
          <option value="">Registadas e anuladas</option>
          <option value="ISSUED">{SALE_STATUS_LABEL.ISSUED}s</option>
          <option value="CANCELLED">{SALE_STATUS_LABEL.CANCELLED}s</option>
        </Select>
      </div>
      <div>
        <label htmlFor="sf-payment" className="sr-only">
          Forma de pagamento
        </label>
        <Select id="sf-payment" className="w-auto" value={params.get('pagamento') ?? ''} onChange={(e) => apply({ pagamento: e.target.value })}>
          <option value="">Todas as formas de pagamento</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {PAYMENT_LABEL[m]}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex items-center gap-1">
        <label htmlFor="sf-from" className="sr-only">
          Desde
        </label>
        <Input id="sf-from" type="date" className="w-auto" value={params.get('from') ?? ''} onChange={(e) => apply({ from: e.target.value })} />
        <span className="text-sm text-muted">a</span>
        <label htmlFor="sf-to" className="sr-only">
          Até
        </label>
        <Input id="sf-to" type="date" className="w-auto" value={params.get('to') ?? ''} onChange={(e) => apply({ to: e.target.value })} />
      </div>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])))}>
          <X aria-hidden /> Limpar
        </Button>
      )}
    </div>
  );
}
