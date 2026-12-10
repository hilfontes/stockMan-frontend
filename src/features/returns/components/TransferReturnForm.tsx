'use client';

import { Loader2, Undo2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import type { CommandResult } from '@/features/transfers/actions/transfer-actions';
import { TRANSFER_ROUTES } from '@/features/transfers/routes';
import { cn, formatDate, formatQuantity } from '@/lib/utils';
import { createTransferReturn } from '../actions/return-actions';
import { TRANSFER_RETURN_REASON_LABEL } from '../labels';
import type { TransferReturnReason, TransferReturnSource } from '../types';

const num = (v: string) => {
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const keyOf = (l: { product: { id: string }; lotNumber: string | null }) => `${l.product.id}|${l.lotNumber ?? ''}`;

/** UC-T10 Retorno ao Ponto de Origem — linhas/lotes recebidos e quantidades a devolver. */
export function TransferReturnForm({ source }: { source: TransferReturnSource }) {
  const router = useRouter();
  const [qty, setQty] = useState<Record<string, string>>({});
  const [reason, setReason] = useState<TransferReturnReason | ''>('');
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const shortfalls = result && !result.ok ? (result.shortfalls ?? []) : [];
  const chosen = source.lines.filter((l) => num(qty[keyOf(l)] ?? '') > 0);
  const autoApprove = !!reason && source.autoApproveReasons.includes(reason);
  const invalid = chosen.some((l) => num(qty[keyOf(l)] ?? '') > Math.min(l.returnableQty, l.available) + 1e-9);

  const fillAll = () => setQty(Object.fromEntries(source.lines.map((l) => [keyOf(l), String(Math.min(l.returnableQty, l.available) || '')])));

  const submit = () =>
    startTransition(async () => {
      setResult(null);
      const outcome = await createTransferReturn({
        transferId: source.transfer.id,
        reason: reason as TransferReturnReason,
        notes: notes.trim() || undefined,
        lines: chosen.map((l) => ({ productId: l.product.id, lotNumber: l.lotNumber ?? undefined, quantity: num(qty[keyOf(l)] ?? '') })),
      });
      setResult(outcome);
      if (outcome.ok && outcome.id) router.push(`${TRANSFER_ROUTES.detail(outcome.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
    });

  return (
    <div className="space-y-5">
      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Produtos recebidos</CardTitle>
          <Button variant="ghost" size="sm" onClick={fillAll}>
            Devolver tudo o que for possível
          </Button>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <Table>
            <THead>
              <tr>
                <TH>Produto</TH>
                <TH>Lote / Validade</TH>
                <TH className="text-right">Recebida</TH>
                <TH className="text-right">Já devolvida</TH>
                <TH className="text-right">Devolvível</TH>
                <TH className="text-right">Disponível</TH>
                <TH>A devolver</TH>
              </tr>
            </THead>
            <TBody>
              {source.lines.map((l) => {
                const k = keyOf(l);
                const value = num(qty[k] ?? '');
                const max = Math.min(l.returnableQty, l.available);
                const over = value > max + 1e-9;
                const shortfall = shortfalls.some((s) => s.productId === l.product.id && (!s.lotNumber || s.lotNumber === l.lotNumber));
                return (
                  <TR key={k} className={cn('align-top', l.returnableQty <= 0 && 'opacity-60')}>
                    <TD>
                      <p className="font-medium">{l.product.name}</p>
                      <p className="font-mono text-xs text-muted">
                        {l.product.sku} · {l.product.unitCode}
                      </p>
                      {over && (
                        <p className="mt-1 text-xs text-status-out">
                          {value > l.returnableQty + 1e-9 ? 'Excede o que ainda pode ser devolvido' : 'Excede o stock disponível no ponto'}
                        </p>
                      )}
                      {shortfall && !over && <p className="mt-1 text-xs text-status-out">Stock insuficiente</p>}
                    </TD>
                    <TD className="whitespace-nowrap">{l.lotNumber ? `${l.lotNumber} · ${formatDate(l.expiryDate)}` : '—'}</TD>
                    <TD className="text-right tabular-nums">{formatQuantity(l.receivedQty)}</TD>
                    <TD className="text-right tabular-nums">{l.alreadyReturned ? formatQuantity(l.alreadyReturned) : '—'}</TD>
                    <TD className="text-right tabular-nums">{formatQuantity(l.returnableQty)}</TD>
                    <TD className={cn('text-right tabular-nums', l.available < l.returnableQty && 'text-status-low')}>{formatQuantity(l.available)}</TD>
                    <TD>
                      <label htmlFor={`rq-${k}`} className="sr-only">
                        Quantidade a devolver de {l.product.name}
                      </label>
                      <Input
                        id={`rq-${k}`}
                        type="number"
                        min={0}
                        max={max}
                        step="any"
                        className="w-24 text-right"
                        placeholder="0"
                        value={qty[k] ?? ''}
                        disabled={max <= 0}
                        aria-invalid={over || shortfall}
                        onChange={(e) => setQty((c) => ({ ...c, [k]: e.target.value }))}
                      />
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Motivo do retorno</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Field label="Motivo" htmlFor="return-reason" required>
            <Select id="return-reason" value={reason} onChange={(e) => setReason(e.target.value as TransferReturnReason)} required>
              <option value="" disabled>
                Escolha o motivo
              </option>
              {(Object.keys(TRANSFER_RETURN_REASON_LABEL) as TransferReturnReason[]).map((r) => (
                <option key={r} value={r}>
                  {TRANSFER_RETURN_REASON_LABEL[r]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Observações" htmlFor="return-notes" className="md:col-span-2">
            <Textarea id="return-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
          </Field>
          {reason && (
            <Alert tone="info" className="md:col-span-3">
              {autoApprove
                ? 'Por definição da UN, este motivo dispensa aprovação: o retorno fica aprovado de imediato e o stock reservado, pronto para expedição.'
                : 'O retorno é submetido e segue o circuito normal de aprovação de remessas antes da expedição.'}
            </Alert>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button variant="ghost" size="lg" onClick={() => router.back()} disabled={pending}>
          Voltar
        </Button>
        <Button size="lg" onClick={submit} disabled={pending || !reason || chosen.length === 0 || invalid}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Undo2 aria-hidden />} Criar retorno à origem
        </Button>
      </div>
    </div>
  );
}
