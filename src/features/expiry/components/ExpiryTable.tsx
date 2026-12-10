'use client';

import { ArrowDown, ArrowUp, ArrowRightLeft, Loader2, PackageMinus, Tag, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { cn, formatDate, formatMoney, formatQuantity, toQueryString } from '@/lib/utils';
import { setLotsPromotion } from '../actions/expiry-actions';
import { expiryBadge } from '../labels';
import type { ExpiryLotRow, ExpirySort } from '../types';

type Message = { tone: 'success' | 'error' | 'info'; text: string } | null;

/** UC-S11 Validades 2–4 — lotes com seleção e ações (abater, transferir, promoção). */
export function ExpiryTable({ rows, currency, canManage }: { rows: ExpiryLotRow[]; currency: string; canManage: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<Message>(null);
  const [pending, startTransition] = useTransition();
  const chosen = rows.filter((r) => selected.has(r.id));
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  /** "Abater" e "Transferir" exigem lotes do mesmo ponto de stock. */
  const samePoint = (): string | null => {
    const points = new Set(chosen.map((r) => r.stockPoint.id));
    if (points.size === 1) return chosen[0]!.stockPoint.id;
    setMessage({ tone: 'error', text: 'Selecione lotes de um único ponto de stock (um documento por ponto).' });
    return null;
  };

  const writeOff = () => {
    const point = samePoint();
    if (!point) return;
    router.push(`${ROUTES.adjustments}/novo${toQueryString({ ponto: point, motivo: 'EXPIRED', direcao: 'OUT', lotes: chosen.map((r) => r.id).join(',') })}`);
  };

  const transfer = () => {
    const point = samePoint();
    if (!point) return;
    if (chosen.some((r) => r.daysToExpire < 0)) {
      setMessage({ tone: 'error', text: 'Lotes expirados não podem ser expedidos em remessa. Retire-os da seleção ou abata-os.' });
      return;
    }
    const productIds = [...new Set(chosen.map((r) => r.product.id))].join(',');
    router.push(`${ROUTES.transfers}/nova${toQueryString({ origem: point, produtos: productIds })}`);
  };

  const promote = (onPromotion: boolean) =>
    startTransition(async () => {
      const result = await setLotsPromotion([...selected], onPromotion);
      setMessage(result.ok ? { tone: 'success', text: result.message } : { tone: 'error', text: result.error });
      if (result.ok) {
        setSelected(new Set());
        router.refresh();
      }
    });

  const sort = params.get('sort') ?? 'expiry';
  const order = params.get('order') === 'desc' ? 'desc' : 'asc';
  const sortHref = (key: ExpirySort) => {
    const next = new URLSearchParams(params.toString());
    next.set('sort', key);
    next.set('order', sort === key && order === 'asc' ? 'desc' : 'asc');
    next.delete('page');
    return `${pathname}?${next.toString()}`;
  };
  const sortHeader = (label: string, field: ExpirySort, className?: string) => (
    <TH className={className} aria-sort={sort === field ? (order === 'asc' ? 'ascending' : 'descending') : undefined}>
      <Link href={sortHref(field)} className="inline-flex items-center gap-1 hover:text-foreground">
        {label}
        {sort === field && (order === 'asc' ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />)}
      </Link>
    </TH>
  );

  return (
    <div>
      {canManage && (selected.size > 0 || message) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          {selected.size > 0 && (
            <>
              <span className="mr-1 text-sm text-muted">{selected.size} lote(s) selecionado(s)</span>
              <Button size="sm" onClick={writeOff} disabled={pending}>
                <PackageMinus aria-hidden /> Abater
              </Button>
              <Button size="sm" variant="secondary" onClick={transfer} disabled={pending}>
                <ArrowRightLeft aria-hidden /> Transferir para outro ponto
              </Button>
              <Button size="sm" variant="secondary" onClick={() => promote(true)} disabled={pending}>
                {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Tag aria-hidden />} Marcar promoção
              </Button>
              <Button size="sm" variant="ghost" onClick={() => promote(false)} disabled={pending}>
                <X aria-hidden /> Desmarcar promoção
              </Button>
            </>
          )}
          {message && (
            <Alert tone={message.tone} className="w-full">
              {message.text}
            </Alert>
          )}
        </div>
      )}
      <Table>
        <THead>
          <tr>
            {canManage && (
              <TH className="w-10">
                <Checkbox
                  aria-label="Selecionar todos os lotes da página"
                  checked={allSelected}
                  onChange={() => {
                    setMessage(null);
                    setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)));
                  }}
                />
              </TH>
            )}
            <TH>Ponto de stock</TH>
            {sortHeader('Produto', 'product')}
            <TH>Lote</TH>
            {sortHeader('Validade', 'expiry')}
            <TH>Dias para expirar</TH>
            {sortHeader('Quantidade', 'quantity', 'text-right')}
            {sortHeader('Valor', 'value', 'text-right')}
          </tr>
        </THead>
        <TBody>
          {rows.map((r) => {
            const badge = expiryBadge(r);
            return (
              <TR key={r.id} className={cn(selected.has(r.id) && 'bg-primary-soft/40')}>
                {canManage && (
                  <TD>
                    <Checkbox
                      aria-label={`Selecionar lote ${r.lotNumber} de ${r.product.name}`}
                      checked={selected.has(r.id)}
                      onChange={() => {
                        setMessage(null);
                        toggle(r.id);
                      }}
                    />
                  </TD>
                )}
                <TD>
                  <p className="whitespace-nowrap">{r.stockPoint.name}</p>
                  <p className="text-xs text-muted">{r.businessUnit.name}</p>
                </TD>
                <TD>
                  <Link href={`${ROUTES.stock}/${r.product.id}`} className="font-medium hover:text-link hover:underline">
                    {r.product.name}
                  </Link>
                  <p className="font-mono text-xs text-muted">{r.product.sku}</p>
                </TD>
                <TD>
                  <span className="font-mono text-xs">{r.lotNumber}</span>
                  {r.onPromotion && (
                    <Badge tone="info" className="ml-2">
                      <Tag className="size-3" aria-hidden /> Promoção
                    </Badge>
                  )}
                </TD>
                <TD className="whitespace-nowrap">{formatDate(r.expiryDate)}</TD>
                <TD>
                  <Badge tone={badge.tone} dot>
                    {badge.label}
                  </Badge>
                </TD>
                <TD className="text-right whitespace-nowrap tabular-nums">
                  {formatQuantity(r.quantity)} <span className="text-xs text-muted">{r.product.unitCode}</span>
                </TD>
                <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(r.value, currency)}</TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
    </div>
  );
}
