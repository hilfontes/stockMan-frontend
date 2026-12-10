'use client';

import { ArrowLeftRight, Eye, History, MoreHorizontal, SlidersHorizontal, Target } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import type { StockRow } from '@/features/dashboard/types';
import { cn, formatMoney, formatQuantity } from '@/lib/utils';
import { SortableHeader } from './SortableHeader';
import { StockStatusBadge } from './StockStatusBadge';

interface StockTableProps {
  rows: StockRow[];
  currency: string;
  canCreateTransfer: boolean;
  canManageStock: boolean;
}

const rowKey = (row: StockRow) => `${row.productId}:${row.stockPointId ?? 'all'}`;

/** Tabela de produtos (UC-S06 6): sem imagem de produto, seleção múltipla e menu de ações. */
export function StockTable({ rows, currency, canCreateTransfer, canManageStock }: StockTableProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(rowKey(r)));

  const toggle = (key: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const selectedRows = rows.filter((r) => selected.has(rowKey(r)));
  const transferHref = `${ROUTES.transfers}/nova?produtos=${selectedRows.map((r) => r.productId).join(',')}`;

  return (
    <>
      {selectedRows.length > 0 && canCreateTransfer && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary-soft px-4 py-2 text-sm">
          <span className="font-medium text-link">{selectedRows.length} selecionado(s)</span>
          <div className="flex gap-2">
            <button type="button" className={buttonVariants({ variant: 'ghost', size: 'sm' })} onClick={() => setSelected(new Set())}>
              Limpar seleção
            </button>
            <Link href={transferHref} className={buttonVariants({ size: 'sm' })}>
              <ArrowLeftRight aria-hidden /> Criar remessa com {selectedRows.length} selecionado(s)
            </Link>
          </div>
        </div>
      )}
      <Table>
        <THead>
          <tr>
            <TH className="w-10">
              <Checkbox
                aria-label="Selecionar todos"
                checked={allSelected}
                onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map(rowKey)))}
              />
            </TH>
            <SortableHeader field="name" label="Nome do Produto" />
            <SortableHeader field="category" label="Categoria" />
            <SortableHeader field="sku" label="SKU" />
            <SortableHeader field="incoming" label="A Receber" className="text-right" />
            <SortableHeader field="quantity" label="Stock" className="text-right" />
            <SortableHeader field="status" label="Estado" />
            <SortableHeader field="price" label="Preço" className="text-right" />
            <TH className="w-16 text-center">Ação</TH>
          </tr>
        </THead>
        <TBody>
          {rows.map((row) => {
            const key = rowKey(row);
            return (
              <TR key={key} className={cn(selected.has(key) && 'bg-primary-soft/60')}>
                <TD>
                  <Checkbox aria-label={`Selecionar ${row.name}`} checked={selected.has(key)} onChange={() => toggle(key)} />
                </TD>
                <TD>
                  <p className={cn('font-medium', !row.productActive && 'text-muted line-through')}>{row.name}</p>
                  <p className="text-xs text-muted">
                    {row.unitCode}
                    {row.pointCount > 1 && ` · ${row.pointCount} pontos`}
                    {row.nextExpiry && <span className="ml-1 text-status-expiring">· validade próxima</span>}
                  </p>
                </TD>
                <TD className="text-muted">{row.categoryName}</TD>
                <TD className="font-mono text-xs">{row.sku}</TD>
                <TD className="text-right tabular-nums">{row.incoming > 0 ? formatQuantity(row.incoming) : '—'}</TD>
                <TD className="text-right tabular-nums" title={row.reserved > 0 ? `Reservado: ${formatQuantity(row.reserved)}` : undefined}>
                  <span className="font-medium">{formatQuantity(row.quantity)}</span>
                  {row.reserved > 0 && <span className="block text-xs text-muted">{formatQuantity(row.reserved)} res.</span>}
                </TD>
                <TD>
                  <StockStatusBadge status={row.status} />
                </TD>
                <TD className="text-right tabular-nums">
                  {formatMoney(row.costPrice, currency, 2)}
                  <span className="block text-xs text-muted">{formatMoney(row.value, currency)}</span>
                </TD>
                <TD className="text-center">
                  <RowActions row={row} canCreateTransfer={canCreateTransfer} canManageStock={canManageStock} />
                </TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
    </>
  );
}

function RowActions({ row, canCreateTransfer, canManageStock }: { row: StockRow; canCreateTransfer: boolean; canManageStock: boolean }) {
  const itemClass = 'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm hover:bg-surface-muted [&_svg]:size-4 [&_svg]:text-muted';
  return (
    <DropdownMenu
      trigger={({ toggle, open, id }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={id}
          aria-label={`Ações para ${row.name}`}
          className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-foreground"
        >
          <MoreHorizontal className="size-4" />
        </button>
      )}
    >
      {(close) => (
        <div onClick={close}>
          <Link href={`${ROUTES.stock}/${row.productId}`} className={itemClass}>
            <Eye /> Ver detalhe
          </Link>
          {canCreateTransfer && (
            <Link href={`${ROUTES.transfers}/nova?produtos=${row.productId}`} className={itemClass}>
              <ArrowLeftRight /> Criar remessa
            </Link>
          )}
          <Link href={`${ROUTES.movements}?produto=${row.productId}`} className={itemClass}>
            <History /> Ver movimentos
          </Link>
          {canManageStock && (
            <>
              <Link href={`${ROUTES.adjustments}?produto=${row.productId}`} className={itemClass}>
                <SlidersHorizontal /> Ajustar stock
              </Link>
              <Link href={`${ROUTES.stock}/${row.productId}#parametros`} className={itemClass}>
                <Target /> Definir mínimo/máximo
              </Link>
            </>
          )}
        </div>
      )}
    </DropdownMenu>
  );
}
