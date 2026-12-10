'use client';

import { ArrowRight, CheckCheck, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatDate, formatMoney, formatQuantity } from '@/lib/utils';
import { bulkApproveTransfers, type CommandResult } from '../actions/transfer-actions';
import { ACTION_LABEL, TYPE_LABEL } from '../labels';
import { actionHref, TRANSFER_ROUTES } from '../routes';
import type { TransferListRow } from '../types';
import { TransferStatusBadge } from './TransferStatusBadge';

interface TransferTableProps {
  rows: TransferListRow[];
  currency: string;
}

/** UC-T01 5 — tabela de remessas com ação principal contextual e aprovação em massa (UC-T03 A4). */
export function TransferTable({ rows, currency }: TransferTableProps) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const approvable = rows.filter((r) => r.actions.includes('APPROVE'));
  const allSelected = approvable.length > 0 && approvable.every((r) => selected.has(r.id));

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const approveSelected = () =>
    startTransition(async () => {
      const outcome = await bulkApproveTransfers([...selected]);
      setResult(outcome);
      if (outcome.ok) {
        setSelected(new Set());
        router.refresh();
      }
    });

  return (
    <div>
      {(selected.size > 0 || result) && (
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          {selected.size > 0 && (
            <>
              <span className="text-sm text-muted">{selected.size} selecionada(s)</span>
              <Button size="sm" onClick={approveSelected} disabled={pending}>
                {pending ? <Loader2 className="animate-spin" aria-hidden /> : <CheckCheck aria-hidden />}
                Aprovar selecionadas
              </Button>
            </>
          )}
          {result && (
            <Alert tone={result.ok ? 'success' : 'error'} className="flex-1">
              {result.ok ? result.message : result.error}
            </Alert>
          )}
        </div>
      )}
      <Table>
        <THead>
          <tr>
            <TH className="w-10">
              {approvable.length > 0 && (
                <Checkbox
                  aria-label="Selecionar todas as remessas por aprovar"
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? new Set() : new Set(approvable.map((r) => r.id)))}
                />
              )}
            </TH>
            <TH>Remessa</TH>
            <TH>Origem → Destino</TH>
            <TH>Estado</TH>
            <TH className="text-right">Linhas</TH>
            <TH className="text-right">Quantidade</TH>
            <TH className="text-right">Valor</TH>
            <TH>Criada</TH>
            <TH>Chegada prevista</TH>
            <TH className="text-right">Ação</TH>
          </tr>
        </THead>
        <TBody>
          {rows.map((r) => (
            <TR key={r.id}>
              <TD>
                {r.actions.includes('APPROVE') && (
                  <Checkbox aria-label={`Selecionar ${r.number ?? 'remessa'}`} checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                )}
              </TD>
              <TD>
                <Link href={TRANSFER_ROUTES.detail(r.id)} className="font-medium hover:text-link hover:underline">
                  {r.number ?? 'Rascunho'}
                </Link>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {r.type !== 'INTERNAL' && <Badge tone="info">{TYPE_LABEL[r.type]}</Badge>}
                  {r.priority === 'URGENT' && <Badge tone="out">Urgente</Badge>}
                </div>
              </TD>
              <TD>
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span title={r.origin.businessUnitName}>{r.origin.name}</span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted" aria-hidden />
                  <span title={r.destination.businessUnitName}>{r.destination.name}</span>
                </div>
                {r.interUnit && (
                  <p className="text-xs text-muted">
                    {r.origin.businessUnitCode} → {r.destination.businessUnitCode}
                  </p>
                )}
              </TD>
              <TD>
                <TransferStatusBadge status={r.status} overdue={r.overdue} />
              </TD>
              <TD className="text-right tabular-nums">{r.lineCount}</TD>
              <TD className="text-right tabular-nums">{formatQuantity(r.totalQty)}</TD>
              <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(r.totalValue, currency)}</TD>
              <TD className="whitespace-nowrap">
                {formatDate(r.createdAt)}
                <p className="text-xs text-muted">{r.createdBy.name}</p>
              </TD>
              <TD className="whitespace-nowrap">{formatDate(r.expectedArrivalDate)}</TD>
              <TD className="text-right">
                {r.primaryAction ? (
                  <Link href={actionHref(r.id, r.primaryAction)} className={buttonVariants({ size: 'sm' })}>
                    {ACTION_LABEL[r.primaryAction]}
                  </Link>
                ) : (
                  <Link href={TRANSFER_ROUTES.detail(r.id)} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                    Ver
                  </Link>
                )}
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
    </div>
  );
}
