'use client';

import { Link2Off, Loader2, Save, Send, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { RECEIPT_ROUTES } from '@/features/receipts/routes';
import type { SupplierOption } from '@/features/receipts/types';
import type { CatalogProduct, CommandResult } from '@/features/transfers/actions/transfer-actions';
import { ProductPicker } from '@/features/transfers/components/ProductPicker';
import { cn, formatDate, formatMoney, formatQuantity } from '@/lib/utils';
import { fetchReturnStock, saveSupplierReturn } from '../actions/return-actions';
import { RETURN_REASON_LABEL } from '../labels';
import { RETURN_ROUTES } from '../routes';
import { lineFromStock, type ReturnEditorInitial, type ReturnEditorLine } from '../editor-lines';
import type { SupplierReturnReason } from '../types';

interface SupplierReturnEditorProps {
  initial: ReturnEditorInitial;
  suppliers: SupplierOption[];
  stockPoints: { id: string; name: string; group: string }[];
  currency: string;
}

const num = (v: string) => {
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** UC-T10 1–4 — Nova devolução a fornecedor / editar rascunho. */
export function SupplierReturnEditor({ initial, suppliers, stockPoints, currency }: SupplierReturnEditorProps) {
  const router = useRouter();
  const [form, setForm] = useState({ stockPointId: initial.stockPointId, supplierId: initial.supplierId, reason: initial.reason, notes: initial.notes });
  const [receipt, setReceipt] = useState(initial.receipt);
  const [lines, setLines] = useState<ReturnEditorLine[]>(initial.lines);
  const [approvalLimit, setApprovalLimit] = useState<number | null>(initial.approvalLimit);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [loadingStock, startLoading] = useTransition();
  const errors = result && !result.ok ? result.fieldErrors : undefined;
  const shortfalls = result && !result.ok ? (result.shortfalls ?? []) : [];
  const groups = [...new Set(stockPoints.map((p) => p.group))];
  const linked = receipt !== null;

  const update = (key: string, changes: Partial<ReturnEditorLine>) => setLines((c) => c.map((l) => (l.key === key ? { ...l, ...changes } : l)));
  const chosen = lines.filter((l) => num(l.quantity) > 0);
  const total = chosen.reduce((s, l) => s + num(l.quantity) * l.unitCost, 0);
  const aboveLimit = approvalLimit !== null && total > approvalLimit + 1e-9;
  const canSave = !!form.stockPointId && !!form.supplierId && !!form.reason && chosen.length > 0;

  /** Ponto mudou (modo livre): recarrega disponível, lotes e limite de aprovação da UN. */
  const changePoint = (stockPointId: string) => {
    setForm((f) => ({ ...f, stockPointId }));
    if (!stockPointId) return;
    startLoading(async () => {
      const data = await fetchReturnStock(
        stockPointId,
        lines.map((l) => l.product.id),
      );
      if (!data) return;
      setApprovalLimit(data.point.approvalLimit);
      const byProduct = new Map(data.products.map((p) => [p.product.id, p]));
      setLines((current) => current.map((l) => (byProduct.has(l.product.id) ? lineFromStock(byProduct.get(l.product.id)!, l) : l)));
    });
  };

  const addProduct = (product: CatalogProduct) => {
    if (!form.stockPointId) {
      setResult({ ok: false, error: 'Escolha primeiro o ponto de stock que devolve' });
      return;
    }
    setResult(null);
    startLoading(async () => {
      const data = await fetchReturnStock(form.stockPointId, [product.id]);
      const option = data?.products[0];
      if (!option) {
        setResult({ ok: false, error: `Não foi possível obter o stock de "${product.name}"` });
        return;
      }
      setApprovalLimit(data.point.approvalLimit);
      setLines((current) => {
        const existing = !option.product.tracksExpiry ? current.find((l) => l.product.id === option.product.id) : undefined;
        if (existing) return current.map((l) => (l === existing ? { ...l, quantity: String(num(l.quantity) + 1) } : l));
        return [...current, { ...lineFromStock(option), quantity: '1' }];
      });
    });
  };

  /** Desliga a receção original: as linhas com quantidade passam a linhas livres (custo atual). */
  const unlinkReceipt = () => {
    setReceipt(null);
    setLines((current) =>
      current
        .filter((l) => num(l.quantity) > 0)
        .map((l) => ({
          ...l,
          receiptLineId: null,
          unitCost: l.product.costPrice,
          received: null,
          returned: null,
          returnable: null,
        })),
    );
  };

  const submit = (andSubmit: boolean) => {
    setResult(null);
    startTransition(async () => {
      const outcome = await saveSupplierReturn({
        id: initial.id,
        stockPointId: form.stockPointId,
        supplierId: form.supplierId,
        receiptId: receipt?.id,
        reason: form.reason as SupplierReturnReason,
        notes: form.notes.trim() || undefined,
        submit: andSubmit,
        lines: chosen.map((l) => ({
          productId: l.product.id,
          receiptLineId: l.receiptLineId ?? undefined,
          lotNumber: l.product.tracksExpiry ? l.lotNumber || undefined : undefined,
          quantity: num(l.quantity),
          notes: l.notes.trim() || undefined,
        })),
      });
      setResult(outcome);
      if (outcome.ok && outcome.id) router.push(`${RETURN_ROUTES.detail(outcome.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
    });
  };

  return (
    <div className="space-y-5">
      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Fornecedor e motivo</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Field label="Ponto de stock que devolve" htmlFor="stockPointId" required error={errors?.stockPointId}>
            <Select id="stockPointId" value={form.stockPointId} onChange={(e) => changePoint(e.target.value)} required disabled={linked}>
              <option value="" disabled>
                Escolha o ponto
              </option>
              {groups.map((g) => (
                <optgroup key={g} label={g}>
                  {stockPoints
                    .filter((p) => p.group === g)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </Select>
          </Field>
          <Field label="Fornecedor" htmlFor="supplierId" required error={errors?.supplierId}>
            <Select id="supplierId" value={form.supplierId} onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))} required disabled={linked}>
              <option value="" disabled>
                Escolha o fornecedor
              </option>
              {suppliers
                .filter((s) => s.status === 'ACTIVE' || s.id === form.supplierId)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.nif})
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Motivo" htmlFor="reason" required error={errors?.reason}>
            <Select id="reason" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value as SupplierReturnReason }))} required>
              <option value="" disabled>
                Escolha o motivo
              </option>
              {(Object.keys(RETURN_REASON_LABEL) as SupplierReturnReason[]).map((r) => (
                <option key={r} value={r}>
                  {RETURN_REASON_LABEL[r]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Observações" htmlFor="notes" className="md:col-span-3" hint="Ex.: descrição do defeito, referência do contacto com o fornecedor">
            <Textarea id="notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} maxLength={1000} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Produtos a devolver</CardTitle>
            {receipt && (
              <p className="mt-1 text-sm text-muted">
                Receção original{' '}
                <Link href={RECEIPT_ROUTES.detail(receipt.id)} className="text-link hover:underline">
                  {receipt.number ?? '—'}
                </Link>
                {receipt.documentLabel && ` · ${receipt.documentLabel}`} · recebida {formatDate(receipt.receivedDate)}. As quantidades estão limitadas ao recebido.
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            {loadingStock && <Loader2 className="size-4 animate-spin text-muted" aria-label="A carregar stock" />}
            <span className="text-sm text-muted">
              {chosen.length} linha(s) · {formatMoney(total, currency, 2)}
            </span>
            {receipt && (
              <Button variant="ghost" size="sm" onClick={unlinkReceipt}>
                <Link2Off aria-hidden /> Desligar da receção
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!receipt && <ProductPicker onPick={addProduct} disabled={!form.stockPointId} placeholder={form.stockPointId ? undefined : 'Escolha primeiro o ponto de stock'} />}
          {aboveLimit && (
            <Alert tone="info">
              O valor ({formatMoney(total, currency, 2)}) excede o limite de aprovação da UN ({formatMoney(approvalLimit ?? 0, currency)}): depois de submetida, a devolução aguarda
              aprovação do Administrador da UN.
            </Alert>
          )}
          {lines.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
              Pesquise ou leia o código de barras para adicionar os produtos a devolver.
            </p>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Produto</TH>
                  <TH>Lote / Validade</TH>
                  {linked && <TH className="text-right">Recebida</TH>}
                  {linked && <TH className="text-right">Devolvível</TH>}
                  <TH className="text-right">Disponível</TH>
                  <TH>A devolver</TH>
                  <TH className="text-right">Custo unit.</TH>
                  <TH className="text-right">Valor</TH>
                  <TH>Notas</TH>
                  {!linked && (
                    <TH className="w-10">
                      <span className="sr-only">Remover</span>
                    </TH>
                  )}
                </tr>
              </THead>
              <TBody>
                {lines.map((l) => {
                  const qty = num(l.quantity);
                  const lot = l.lots.find((x) => x.lotNumber === l.lotNumber);
                  const available = l.product.tracksExpiry ? Math.min(l.available, lot?.quantity ?? 0) : l.available;
                  const overReturnable = l.returnable !== null && qty > l.returnable + 1e-9;
                  const overStock = qty > available + 1e-9;
                  const shortfall = shortfalls.some((s) => s.productId === l.product.id && (!s.lotNumber || s.lotNumber === l.lotNumber));
                  return (
                    <TR key={l.key} className={cn('align-top', linked && qty === 0 && 'opacity-70')}>
                      <TD>
                        <p className="font-medium">{l.product.name}</p>
                        <p className="font-mono text-xs text-muted">
                          {l.product.sku} · {l.product.unitCode}
                        </p>
                        {overReturnable && <p className="mt-1 text-xs text-status-out">Excede o que ainda pode ser devolvido desta receção</p>}
                        {(overStock || shortfall) && <p className="mt-1 text-xs text-status-out">Excede o stock disponível no ponto</p>}
                      </TD>
                      <TD>
                        {!l.product.tracksExpiry ? (
                          <span className="text-muted">—</span>
                        ) : linked || l.lots.length === 0 ? (
                          <span className="whitespace-nowrap">
                            {l.lotNumber ? `${l.lotNumber} · ${formatDate(l.expiryDate ?? lot?.expiryDate)}` : <span className="text-status-out">Sem lotes com stock</span>}
                          </span>
                        ) : (
                          <>
                            <label htmlFor={`lot-${l.key}`} className="sr-only">
                              Lote de {l.product.name}
                            </label>
                            <Select
                              id={`lot-${l.key}`}
                              className="w-auto min-w-44"
                              value={l.lotNumber}
                              onChange={(e) => update(l.key, { lotNumber: e.target.value, expiryDate: l.lots.find((x) => x.lotNumber === e.target.value)?.expiryDate ?? null })}
                            >
                              {l.lots.map((x) => (
                                <option key={x.lotNumber} value={x.lotNumber}>
                                  {x.lotNumber} · val. {formatDate(x.expiryDate)} · {formatQuantity(x.quantity)}
                                </option>
                              ))}
                            </Select>
                          </>
                        )}
                      </TD>
                      {linked && <TD className="text-right tabular-nums">{l.received === null ? '—' : formatQuantity(l.received)}</TD>}
                      {linked && (
                        <TD className="text-right tabular-nums">
                          {l.returnable === null ? '—' : formatQuantity(l.returnable)}
                          {!!l.returned && <p className="text-xs text-muted">já devolv. {formatQuantity(l.returned)}</p>}
                        </TD>
                      )}
                      <TD className={cn('text-right tabular-nums', overStock && 'text-status-out')}>{formatQuantity(available)}</TD>
                      <TD>
                        <label htmlFor={`qty-${l.key}`} className="sr-only">
                          Quantidade a devolver de {l.product.name}
                        </label>
                        <Input
                          id={`qty-${l.key}`}
                          type="number"
                          min={0}
                          max={l.returnable ?? undefined}
                          step="any"
                          className="w-24 text-right"
                          value={l.quantity}
                          aria-invalid={overReturnable || overStock || shortfall}
                          placeholder="0"
                          onChange={(e) => update(l.key, { quantity: e.target.value })}
                        />
                      </TD>
                      <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.unitCost, currency, 2)}</TD>
                      <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(qty * l.unitCost, currency, 2)}</TD>
                      <TD>
                        <label htmlFor={`notes-${l.key}`} className="sr-only">
                          Notas de {l.product.name}
                        </label>
                        <Input id={`notes-${l.key}`} className="min-w-36" maxLength={250} value={l.notes} onChange={(e) => update(l.key, { notes: e.target.value })} />
                      </TD>
                      {!linked && (
                        <TD>
                          <Button variant="ghost" size="icon" aria-label={`Remover ${l.product.name}`} onClick={() => setLines((c) => c.filter((x) => x.key !== l.key))}>
                            <Trash2 aria-hidden />
                          </Button>
                        </TD>
                      )}
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
          {linked && <p className="text-xs text-muted">Indique a quantidade a devolver nas linhas pretendidas; as linhas a zero não são incluídas.</p>}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button variant="ghost" size="lg" onClick={() => router.back()} disabled={pending}>
          Voltar
        </Button>
        <Button variant="secondary" size="lg" onClick={() => submit(false)} disabled={pending || !canSave}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />} Guardar rascunho
        </Button>
        <Button size="lg" onClick={() => submit(true)} disabled={pending || !canSave}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />} Guardar e submeter
        </Button>
      </div>
    </div>
  );
}
