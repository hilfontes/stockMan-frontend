'use client';

import { ClipboardList, PackagePlus, Truck } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatDate, formatNumber, formatQuantity } from '@/lib/utils';
import { ALERT_STATUS_LABEL, DOCUMENT_TYPE_LABEL, LEVEL_LABEL, LEVEL_TONE, documentHref } from '../labels';
import { orderHref, requisitionHref, transferHref, type SelectionOutcome } from '../selection';
import type { ReplenishmentAlert } from '../types';

interface ReplenishmentTableProps {
  rows: ReplenishmentAlert[];
  /** Gestores: criar remessa, requisição ou encomenda a partir da seleção (passo 6). */
  canAct: boolean;
}

function ActionLink({ outcome, icon: Icon, label, primary }: { outcome: SelectionOutcome | null; icon: typeof Truck; label: string; primary?: boolean }) {
  const variant = primary ? 'primary' : 'secondary';
  if (!outcome?.ok) {
    return (
      <Button size="sm" variant={variant} disabled>
        <Icon aria-hidden /> {label}
      </Button>
    );
  }
  return (
    <Link href={outcome.href} className={buttonVariants({ size: 'sm', variant })}>
      <Icon aria-hidden /> {label}
    </Link>
  );
}

/** UC-S11 passos 3.1 e 6 — lista de alertas com seleção e ações. */
export function ReplenishmentTable({ rows, canAct }: ReplenishmentTableProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const chosen = useMemo(() => rows.filter((r) => selected.has(r.id)), [rows, selected]);
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const transfer = chosen.length ? transferHref(chosen) : null;
  const requisition = chosen.length ? requisitionHref(chosen) : null;
  const order = chosen.length ? orderHref(chosen) : null;
  const error = [transfer, requisition, order].find((o) => o && !o.ok);
  const notes = [transfer, order].flatMap((o) => (o?.ok && o.note ? [o.note] : []));

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div>
      {canAct && (
        <div className="space-y-2 border-b border-border px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">{chosen.length ? `${chosen.length} selecionada(s)` : 'Selecione linhas de um ponto para agir'}</span>
            <ActionLink outcome={transfer} icon={Truck} label="Criar Remessa" primary />
            <ActionLink outcome={requisition} icon={ClipboardList} label="Criar Requisição" />
            <ActionLink outcome={order} icon={PackagePlus} label="Registar Encomenda" />
          </div>
          {error && !error.ok && <Alert tone="error">{error.error}</Alert>}
          {notes.map((n) => (
            <Alert key={n} tone="info">
              {n}
            </Alert>
          ))}
        </div>
      )}
      <Table>
        <THead>
          <tr>
            {canAct && (
              <TH className="w-10">
                <Checkbox
                  aria-label="Selecionar todas as linhas"
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)))}
                />
              </TH>
            )}
            <TH>Ponto de Stock</TH>
            <TH>Produto</TH>
            <TH className="text-right">Stock</TH>
            <TH className="text-right">Mín. / Máx.</TH>
            <TH className="text-right">A Receber</TH>
            <TH className="text-right">Dias restantes</TH>
            <TH className="text-right">Qtd. sugerida</TH>
            <TH>Origem sugerida</TH>
            <TH>Estado</TH>
          </tr>
        </THead>
        <TBody>
          {rows.map((r) => {
            const o = r.suggestedOrigin;
            return (
              <TR key={r.id} className="align-top">
                {canAct && (
                  <TD>
                    <Checkbox aria-label={`Selecionar ${r.product.name} em ${r.stockPoint.name}`} checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                  </TD>
                )}
                <TD>
                  <p className="font-medium whitespace-nowrap">{r.stockPoint.name}</p>
                  <p className="text-xs text-muted">{r.stockPoint.businessUnitName}</p>
                </TD>
                <TD>
                  <p className="font-medium">{r.product.name}</p>
                  <p className="text-xs text-muted">
                    <span className="font-mono">{r.product.sku}</span> · {r.product.categoryName}
                  </p>
                </TD>
                <TD className="text-right whitespace-nowrap tabular-nums">
                  <span className={cn(r.level === 'OUT' ? 'text-status-out' : 'text-status-low', 'font-medium')}>{formatQuantity(r.quantity)}</span>{' '}
                  <span className="text-xs text-muted">{r.product.unitCode}</span>
                  {r.reserved > 0 && <p className="text-xs text-muted">{formatQuantity(r.reserved)} reservado</p>}
                </TD>
                <TD className="text-right whitespace-nowrap tabular-nums">
                  {formatQuantity(r.minStock)} / {r.maxStock === null ? '—' : formatQuantity(r.maxStock)}
                </TD>
                <TD className="text-right tabular-nums">{r.incoming > 0 ? formatQuantity(r.incoming) : '—'}</TD>
                <TD className={cn('text-right tabular-nums', r.daysLeft !== null && r.daysLeft <= 3 && 'text-status-out')}>
                  {r.daysLeft === null ? <span className="text-muted">sem consumo</span> : formatNumber(r.daysLeft, 1)}
                </TD>
                <TD className="text-right whitespace-nowrap tabular-nums">
                  <span className="font-medium">{formatQuantity(r.suggestedQty)}</span>
                  {r.product.packagingFactor && <p className="text-xs text-muted">emb. {formatQuantity(r.product.packagingFactor)}</p>}
                </TD>
                <TD>
                  {o.kind === 'POINT' && (
                    <>
                      <p className="whitespace-nowrap">{o.name}</p>
                      <p className="text-xs text-muted">
                        {o.sameBusinessUnit ? 'Mesma UN' : o.businessUnitName}
                        {o.surplus !== null && ` · excedente ${formatQuantity(o.surplus)}`}
                      </p>
                    </>
                  )}
                  {o.kind === 'SUPPLIER' && (
                    <>
                      <p>{o.name}</p>
                      <p className="text-xs text-muted">Fornecedor preferencial</p>
                    </>
                  )}
                  {o.kind === 'NONE' && <span className="text-muted">—</span>}
                </TD>
                <TD>
                  <div className="flex flex-col items-start gap-1">
                    <Badge tone={LEVEL_TONE[r.level]} dot>
                      {LEVEL_LABEL[r.level]}
                    </Badge>
                    {r.status === 'IN_PROGRESS' && r.document ? (
                      <Link href={documentHref(r.document.type, r.document.id)} className="text-xs whitespace-nowrap text-link hover:underline">
                        {DOCUMENT_TYPE_LABEL[r.document.type]} {r.document.number ?? '(rascunho)'}
                      </Link>
                    ) : (
                      <span className="text-xs text-muted">
                        {ALERT_STATUS_LABEL[r.status]} · {formatDate(r.openedAt)}
                      </span>
                    )}
                  </div>
                </TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
    </div>
  );
}
