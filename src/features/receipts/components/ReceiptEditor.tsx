'use client';

import { CheckCircle2, Loader2, Save, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import type { CatalogProduct, CommandResult } from '@/features/transfers/actions/transfer-actions';
import { ProductPicker } from '@/features/transfers/components/ProductPicker';
import { cn, formatMoney, formatQuantity } from '@/lib/utils';
import { saveReceipt } from '../actions/receipt-actions';
import { DOCUMENT_TYPE_LABEL } from '../labels';
import { RECEIPT_ROUTES } from '../routes';
import type { SupplierDocumentType, SupplierOption } from '../types';

export interface ReceiptEditorLine {
  key: string;
  product: CatalogProduct;
  expectedQty: string;
  quantity: string;
  rejectedQty: string;
  unitCost: string;
  lotNumber: string;
  expiryDate: string;
  notes: string;
}

export interface ReceiptEditorInitial {
  id?: string;
  stockPointId: string;
  supplierId: string;
  documentType: SupplierDocumentType | '';
  documentNumber: string;
  documentDate: string;
  expectedDate: string;
  receivedDate: string;
  orderNumber: string;
  updateCostPrice: boolean;
  notes: string;
  expected: boolean;
  lines: ReceiptEditorLine[];
}

interface ReceiptEditorProps {
  initial: ReceiptEditorInitial;
  suppliers: SupplierOption[];
  stockPoints: { id: string; name: string; group: string }[];
  /** Gestores podem registar receções previstas (A1). */
  canExpect: boolean;
  /** "receive" = registar a chegada de uma receção prevista. */
  mode: 'new' | 'edit' | 'receive';
  currency: string;
}

const num = (v: string) => {
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const today = () => new Date().toISOString().slice(0, 10);

/** UC-T08 — Registar Receção de Stock de Fornecedor. */
export function ReceiptEditor({ initial, suppliers, stockPoints, canExpect, mode, currency }: ReceiptEditorProps) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [lines, setLines] = useState<ReceiptEditorLine[]>(initial.lines);
  const [keepRemainderOpen, setKeepRemainderOpen] = useState(false);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const expected = form.expected;
  const showExpected = expected || lines.some((l) => l.expectedQty !== '');
  const errors = result && !result.ok ? result.fieldErrors : undefined;
  const set = <K extends keyof ReceiptEditorInitial>(key: K, value: ReceiptEditorInitial[K]) => setForm((f) => ({ ...f, [key]: value }));
  const update = (key: string, changes: Partial<ReceiptEditorLine>) => setLines((c) => c.map((l) => (l.key === key ? { ...l, ...changes } : l)));
  const remaining = lines.some((l) => l.expectedQty !== '' && num(l.quantity) < num(l.expectedQty));
  const groups = [...new Set(stockPoints.map((p) => p.group))];

  const total = lines.reduce((s, l) => s + num(expected ? l.expectedQty : l.quantity) * num(l.unitCost), 0);

  const submit = (confirm: boolean) => {
    setResult(null);
    startTransition(async () => {
      const outcome = await saveReceipt({
        id: form.id,
        stockPointId: form.stockPointId,
        supplierId: form.supplierId,
        documentType: form.documentType || undefined,
        documentNumber: form.documentNumber.trim() || undefined,
        documentDate: form.documentDate || undefined,
        expectedDate: expected ? form.expectedDate || undefined : undefined,
        receivedDate: expected ? undefined : form.receivedDate || undefined,
        orderNumber: form.orderNumber.trim() || undefined,
        updateCostPrice: form.updateCostPrice,
        notes: form.notes.trim() || undefined,
        expected,
        confirm,
        keepRemainderOpen: confirm && remaining ? keepRemainderOpen : undefined,
        lines: lines.map((l) => ({
          productId: l.product.id,
          expectedQty: l.expectedQty !== '' ? num(l.expectedQty) : undefined,
          quantity: expected ? 0 : num(l.quantity),
          rejectedQty: expected ? undefined : num(l.rejectedQty) || undefined,
          unitCost: num(l.unitCost),
          lotNumber: l.product.tracksExpiry ? l.lotNumber.trim() || undefined : undefined,
          expiryDate: l.product.tracksExpiry ? l.expiryDate || undefined : undefined,
          notes: l.notes.trim() || undefined,
        })),
      });
      setResult(outcome);
      if (outcome.ok && outcome.id) router.push(`${RECEIPT_ROUTES.detail(outcome.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
    });
  };

  const addProduct = (product: CatalogProduct) =>
    setLines((current) => {
      const existing = !product.tracksExpiry ? current.find((l) => l.product.id === product.id) : undefined;
      if (existing) {
        const field = expected ? 'expectedQty' : 'quantity';
        return current.map((l) => (l === existing ? { ...l, [field]: String(num(l[field]) + 1) } : l));
      }
      return [
        ...current,
        {
          key: `${product.id}-${Date.now()}`,
          product,
          expectedQty: expected ? '1' : '',
          quantity: expected ? '' : '1',
          rejectedQty: '',
          unitCost: String(product.costPrice),
          lotNumber: '',
          expiryDate: '',
          notes: '',
        },
      ];
    });

  return (
    <div className="space-y-5">
      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Fornecedor e documento</CardTitle>
          {canExpect && mode === 'new' && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={expected} onChange={(e) => set('expected', e.target.checked)} />
              Registar como receção prevista (encomenda ainda por chegar)
            </label>
          )}
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Field label="Fornecedor" htmlFor="supplierId" required error={errors?.supplierId}>
            <Select id="supplierId" value={form.supplierId} onChange={(e) => set('supplierId', e.target.value)} required disabled={mode === 'receive'}>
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
          <Field label="Ponto de stock que recebe" htmlFor="stockPointId" required error={errors?.stockPointId}>
            <Select id="stockPointId" value={form.stockPointId} onChange={(e) => set('stockPointId', e.target.value)} required disabled={mode === 'receive'}>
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
          <Field label="Nº da encomenda" htmlFor="orderNumber">
            <Input id="orderNumber" value={form.orderNumber} onChange={(e) => set('orderNumber', e.target.value)} maxLength={60} />
          </Field>
          <Field label="Tipo de documento" htmlFor="documentType" hint={expected ? undefined : 'Obrigatório para confirmar'}>
            <Select id="documentType" value={form.documentType} onChange={(e) => set('documentType', e.target.value as SupplierDocumentType | '')}>
              <option value="">—</option>
              {(Object.keys(DOCUMENT_TYPE_LABEL) as SupplierDocumentType[]).map((t) => (
                <option key={t} value={t}>
                  {DOCUMENT_TYPE_LABEL[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Nº do documento" htmlFor="documentNumber" hint={expected ? undefined : 'Obrigatório para confirmar'}>
            <Input id="documentNumber" value={form.documentNumber} onChange={(e) => set('documentNumber', e.target.value)} maxLength={60} placeholder="FT 2026/123" />
          </Field>
          <Field label="Data do documento" htmlFor="documentDate">
            <Input id="documentDate" type="date" value={form.documentDate} onChange={(e) => set('documentDate', e.target.value)} />
          </Field>
          {expected ? (
            <Field label="Chegada prevista" htmlFor="expectedDate">
              <Input id="expectedDate" type="date" value={form.expectedDate} onChange={(e) => set('expectedDate', e.target.value)} />
            </Field>
          ) : (
            <Field label="Data de receção" htmlFor="receivedDate">
              <Input id="receivedDate" type="date" value={form.receivedDate} max={today()} onChange={(e) => set('receivedDate', e.target.value)} />
            </Field>
          )}
          <div className="flex items-end md:col-span-2">
            <label className="flex items-start gap-2 text-sm">
              <Checkbox className="mt-0.5" checked={form.updateCostPrice} onChange={(e) => set('updateCostPrice', e.target.checked)} />
              <span>
                Atualizar o preço de custo dos produtos
                <span className="block text-xs text-muted">Custo médio ponderado entre o stock existente e esta receção</span>
              </span>
            </label>
          </div>
          <Field label="Observações" htmlFor="notes" className="md:col-span-3">
            <Textarea id="notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={1000} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Produtos</CardTitle>
          <span className="text-sm text-muted">
            {lines.length} linha(s) · {formatMoney(total, currency, 2)}
          </span>
        </CardHeader>
        <CardContent className="space-y-4">
          <ProductPicker onPick={addProduct} />
          {lines.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted">Pesquise ou leia o código de barras para adicionar produtos.</p>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Produto</TH>
                  {showExpected && <TH>Encomendada</TH>}
                  {!expected && <TH>Recebida conforme</TH>}
                  {!expected && <TH>Rejeitada</TH>}
                  <TH>Custo unitário</TH>
                  <TH>Lote / Validade</TH>
                  <TH>Notas</TH>
                  <TH className="w-10">
                    <span className="sr-only">Remover</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {lines.map((l) => {
                  const cost = num(l.unitCost);
                  const variance = l.product.costPrice > 0 ? Math.round(((cost - l.product.costPrice) / l.product.costPrice) * 1000) / 10 : null;
                  const short = l.expectedQty !== '' && !expected && num(l.quantity) < num(l.expectedQty);
                  return (
                    <TR key={l.key} className="align-top">
                      <TD>
                        <p className="font-medium">{l.product.name}</p>
                        <p className="font-mono text-xs text-muted">
                          {l.product.sku} · {l.product.unitCode}
                        </p>
                        {short && <p className="mt-1 text-xs text-status-low">Faltam {formatQuantity(num(l.expectedQty) - num(l.quantity))} face à encomenda</p>}
                      </TD>
                      {showExpected && (
                        <TD>
                          {expected ? (
                            <Input aria-label={`Quantidade encomendada de ${l.product.name}`} type="number" min={0} step="any" className="w-24 text-right" value={l.expectedQty} onChange={(e) => update(l.key, { expectedQty: e.target.value })} />
                          ) : (
                            <span className="tabular-nums">{l.expectedQty === '' ? '—' : formatQuantity(num(l.expectedQty))}</span>
                          )}
                        </TD>
                      )}
                      {!expected && (
                        <TD>
                          <Input aria-label={`Quantidade recebida de ${l.product.name}`} type="number" min={0} step="any" className="w-24 text-right" value={l.quantity} onChange={(e) => update(l.key, { quantity: e.target.value })} />
                        </TD>
                      )}
                      {!expected && (
                        <TD>
                          <Input aria-label={`Quantidade rejeitada de ${l.product.name}`} type="number" min={0} step="any" className="w-20 text-right" value={l.rejectedQty} onChange={(e) => update(l.key, { rejectedQty: e.target.value })} />
                        </TD>
                      )}
                      <TD>
                        <Input aria-label={`Custo unitário de ${l.product.name}`} type="number" min={0} step="0.0001" className="w-28 text-right" value={l.unitCost} onChange={(e) => update(l.key, { unitCost: e.target.value })} />
                        {variance !== null && variance !== 0 && (
                          <p className={cn('mt-1 text-xs', Math.abs(variance) > 10 ? 'text-status-low' : 'text-muted')}>
                            {variance > 0 ? '+' : ''}
                            {variance}% vs. custo atual
                          </p>
                        )}
                      </TD>
                      <TD>
                        {l.product.tracksExpiry ? (
                          <div className="flex flex-col gap-1">
                            <Input aria-label={`Lote de ${l.product.name}`} placeholder="Lote" className="w-32" maxLength={60} value={l.lotNumber} onChange={(e) => update(l.key, { lotNumber: e.target.value })} />
                            <Input aria-label={`Validade de ${l.product.name}`} type="date" className="w-36" min={today()} value={l.expiryDate} onChange={(e) => update(l.key, { expiryDate: e.target.value })} />
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </TD>
                      <TD>
                        <Input aria-label={`Notas de ${l.product.name}`} className="min-w-36" maxLength={250} value={l.notes} onChange={(e) => update(l.key, { notes: e.target.value })} />
                      </TD>
                      <TD>
                        <Button variant="ghost" size="icon" aria-label={`Remover ${l.product.name}`} onClick={() => setLines((c) => c.filter((x) => x.key !== l.key))}>
                          <Trash2 aria-hidden />
                        </Button>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {!expected && remaining && (
          <label className="mr-auto flex items-center gap-2 text-sm">
            <Checkbox checked={keepRemainderOpen} onChange={(e) => setKeepRemainderOpen(e.target.checked)} />
            Manter o saldo por receber numa nova receção prevista
          </label>
        )}
        <Button variant="ghost" size="lg" onClick={() => router.back()} disabled={pending}>
          Voltar
        </Button>
        <Button variant={expected ? 'primary' : 'secondary'} size="lg" onClick={() => submit(false)} disabled={pending || !form.supplierId || !form.stockPointId || lines.length === 0}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />} {expected ? 'Guardar receção prevista' : 'Guardar'}
        </Button>
        {!expected && (
          <Button size="lg" onClick={() => submit(true)} disabled={pending || !form.supplierId || !form.stockPointId || lines.length === 0}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <CheckCircle2 aria-hidden />} Guardar e confirmar
          </Button>
        )}
      </div>
    </div>
  );
}
