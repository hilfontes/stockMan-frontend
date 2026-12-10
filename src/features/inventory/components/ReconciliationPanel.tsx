'use client';

import { CheckCheck, Loader2, RotateCcw, TriangleAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Checkbox, Input } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatDate, formatMoney, formatQuantity } from '@/lib/utils';
import { regularizeInventory, requestInventoryRecount, type InventoryCommandResult } from '../actions/inventory-actions';
import { formatDiffPct, formatSignedMoney, formatSignedQty } from '../format';
import type { InventoryDetail } from '../types';

/** UC-S08 7–11 — apuramento (Em Revisão), aprovação e consulta do regularizado. */
export function ReconciliationPanel({ detail }: { detail: InventoryDetail }) {
  const router = useRouter();
  const id = detail.inventory.id;
  const currency = detail.point.currency;
  const status = detail.inventory.status;
  const canRecount = detail.actions.includes('RECOUNT');
  const canRegularize = detail.actions.includes('REGULARIZE');
  const regularized = status === 'REGULARIZED';
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<InventoryCommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const totals = detail.totals.reconciliation;

  const reasonOf = (lineId: string, fallback: string | null) => reasons[lineId] ?? fallback ?? '';
  const lines = useMemo(() => (onlyDiff ? detail.lines.filter((l) => (l.diffQty ?? 0) !== 0 || l.flagged) : detail.lines), [detail.lines, onlyDiff]);
  const withDiff = detail.lines.filter((l) => Math.abs(l.diffQty ?? 0) > 1e-9);
  const pendingReasons = detail.lines.filter((l) => l.flagged && Math.abs(l.diffQty ?? 0) > 1e-9 && reasonOf(l.id, l.reason).trim().length < 3);
  const allSelected = lines.length > 0 && lines.every((l) => selected.includes(l.id));

  const recount = () =>
    startTransition(async () => {
      const outcome = await requestInventoryRecount(id, selected);
      setResult(outcome);
      if (outcome.ok) {
        setSelected([]);
        router.refresh();
      }
    });

  const regularize = () =>
    startTransition(async () => {
      const payload = detail.lines
        .filter((l) => reasons[l.id] !== undefined || l.reason)
        .map((l) => ({ lineId: l.id, reason: reasonOf(l.id, l.reason).trim() }));
      const outcome = await regularizeInventory(id, payload);
      setResult(outcome);
      setMissing(outcome.ok ? [] : (outcome.lineIds ?? []));
      if (outcome.ok) {
        setConfirmOpen(false);
        router.refresh();
      }
    });

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{regularized ? 'Ajustes de inventário' : 'Apuramento'}</CardTitle>
          <p className="mt-0.5 text-sm text-muted">
            Tolerância da UN: {detail.point.tolerancePct}% · Limite de aprovação: {formatMoney(detail.point.approvalLimit, currency)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canRecount && (
            <Button variant="secondary" onClick={recount} disabled={pending || selected.length === 0}>
              <RotateCcw aria-hidden /> Pedir recontagem{selected.length ? ` (${selected.length})` : ''}
            </Button>
          )}
          {canRegularize && (
            <Button onClick={() => setConfirmOpen(true)} disabled={pending}>
              <CheckCheck aria-hidden /> Regularizar
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {totals && (
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Linhas com diferença', value: `${totals.withDifference} de ${totals.lines}` },
              { label: 'Fora da tolerância', value: String(totals.flagged), tone: totals.flagged ? 'text-status-low' : undefined },
              { label: 'Sobras (valor)', value: formatMoney(totals.positiveValue, currency, 2), tone: 'text-status-ok' },
              { label: 'Faltas (valor)', value: formatMoney(totals.negativeValue, currency, 2), tone: totals.negativeValue ? 'text-status-out' : undefined },
              { label: 'Total das diferenças', value: formatMoney(totals.absValue, currency, 2), hint: `Saldo ${formatSignedMoney(totals.netValue, currency)}` },
            ].map((k) => (
              <div key={k.label} className="rounded-lg border border-border p-3">
                <dt className="text-xs text-muted">{k.label}</dt>
                <dd className={cn('mt-1 text-lg font-semibold tabular-nums', k.tone)}>{k.value}</dd>
                {k.hint && <p className="text-xs text-muted">{k.hint}</p>}
              </div>
            ))}
          </dl>
        )}
        {status === 'REVIEW' && detail.requiresApproval && (
          <Alert tone="info">O total das diferenças excede o limite da UN: ao regularizar, o inventário fica a aguardar aprovação do Administrador da UN.</Alert>
        )}
        {result && !confirmOpen && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />
            Só linhas com diferença
          </label>
          {canRegularize && pendingReasons.length > 0 && (
            <span className="inline-flex items-center gap-1 text-sm text-status-low">
              <TriangleAlert className="size-4" aria-hidden /> Falta o motivo em {pendingReasons.length} linha(s) fora da tolerância
            </span>
          )}
        </div>
      </CardContent>

      <Table>
        <THead>
          <tr>
            {canRecount && (
              <TH className="w-10">
                <Checkbox
                  aria-label="Selecionar todas"
                  checked={allSelected}
                  onChange={(e) => setSelected(e.target.checked ? lines.map((l) => l.id) : [])}
                />
              </TH>
            )}
            <TH>Produto</TH>
            <TH>Lote / Validade</TH>
            <TH className="text-right">Sistema</TH>
            <TH className="text-right">Contado</TH>
            <TH className="text-right">Dif. (un.)</TH>
            <TH className="text-right">Dif. (valor)</TH>
            <TH className="text-right">Dif. (%)</TH>
            {regularized && <TH className="text-right">Ajustado</TH>}
            <TH className="min-w-52">Motivo</TH>
          </tr>
        </THead>
        <TBody>
          {lines.map((l) => {
            const hasDiff = Math.abs(l.diffQty ?? 0) > 1e-9;
            const needsReason = missing.includes(l.id) || (canRegularize && l.flagged && hasDiff && reasonOf(l.id, l.reason).trim().length < 3);
            return (
              <TR key={l.id} className={cn('align-top', l.flagged && 'bg-status-low-soft/60 hover:bg-status-low-soft')}>
                {canRecount && (
                  <TD>
                    <Checkbox
                      aria-label={`Selecionar ${l.product.name}`}
                      checked={selected.includes(l.id)}
                      onChange={(e) => setSelected((s) => (e.target.checked ? [...s, l.id] : s.filter((x) => x !== l.id)))}
                    />
                  </TD>
                )}
                <TD>
                  <p className="font-medium">{l.product.name}</p>
                  <p className="font-mono text-xs text-muted">{l.product.sku}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {l.flagged && <Badge tone="low">Fora da tolerância</Badge>}
                    {l.unexpected && <Badge tone="excess">Não previsto</Badge>}
                    {l.recountNo > 0 && <Badge tone="watch">Recontada {l.recountNo}×</Badge>}
                    {!l.countedBy && l.countedQty !== null && <Badge tone="neutral">Não contada</Badge>}
                  </div>
                </TD>
                <TD className="whitespace-nowrap">{l.lotNumber ? `${l.lotNumber} · ${formatDate(l.expiryDate)}` : '—'}</TD>
                <TD className="text-right tabular-nums">{l.systemQty === null ? '—' : formatQuantity(l.systemQty)}</TD>
                <TD className="text-right tabular-nums">
                  {l.countedQty === null ? '—' : formatQuantity(l.countedQty)}
                  {l.countedBy && <p className="text-xs text-muted">{l.countedBy.name}</p>}
                </TD>
                <TD className={cn('text-right font-medium tabular-nums', hasDiff && ((l.diffQty ?? 0) > 0 ? 'text-status-ok' : 'text-status-out'))}>{formatSignedQty(l.diffQty)}</TD>
                <TD className="text-right whitespace-nowrap tabular-nums">{formatSignedMoney(l.diffValue, currency)}</TD>
                <TD className={cn('text-right tabular-nums', l.flagged && 'font-medium text-status-low')}>{formatDiffPct(l.diffPct, l.diffQty)}</TD>
                {regularized && <TD className="text-right tabular-nums">{formatSignedQty(l.adjustedQty)}</TD>}
                <TD>
                  {canRegularize && hasDiff ? (
                    <>
                      <label htmlFor={`reason-${l.id}`} className="sr-only">
                        Motivo da diferença de {l.product.name}
                      </label>
                      <Input
                        id={`reason-${l.id}`}
                        value={reasonOf(l.id, l.reason)}
                        maxLength={250}
                        onChange={(e) => setReasons((r) => ({ ...r, [l.id]: e.target.value }))}
                        placeholder={l.flagged ? 'Obrigatório' : 'Opcional'}
                        aria-invalid={needsReason}
                      />
                    </>
                  ) : (
                    <span className="text-sm">{l.reason ?? '—'}</span>
                  )}
                </TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
      {lines.length === 0 && <p className="p-6 text-center text-sm text-muted">Sem diferenças a apresentar.</p>}

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Regularizar inventário" description="São criados movimentos de Ajuste de Inventário apenas para as linhas com diferença, aplicados ao stock atual.">
        <div className="space-y-4">
          {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
          {totals && (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Linhas com diferença</dt>
                <dd className="font-medium">{withDiff.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Total das diferenças (valor absoluto)</dt>
                <dd className="font-medium tabular-nums">{formatMoney(totals.absValue, currency, 2)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Sobras / Faltas</dt>
                <dd className="tabular-nums">
                  {formatMoney(totals.positiveValue, currency, 2)} / {formatMoney(totals.negativeValue, currency, 2)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Limite de aprovação da UN</dt>
                <dd className="tabular-nums">{formatMoney(detail.point.approvalLimit, currency)}</dd>
              </div>
            </dl>
          )}
          {pendingReasons.length > 0 && <Alert tone="error">Indique o motivo nas {pendingReasons.length} linha(s) destacadas antes de regularizar.</Alert>}
          {detail.requiresApproval ? (
            <Alert tone="info">Acima do limite: o inventário fica a aguardar aprovação do Administrador da UN. O stock só é ajustado após a aprovação.</Alert>
          ) : (
            <Alert tone="success">Dentro do limite: o stock é ajustado de imediato e o inventário fica Regularizado.</Alert>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Voltar
            </Button>
            <Button onClick={regularize} disabled={pending || pendingReasons.length > 0}>
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              {detail.requiresApproval ? 'Enviar para aprovação' : 'Regularizar'}
            </Button>
          </div>
        </div>
      </Dialog>
    </Card>
  );
}
