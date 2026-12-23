'use client';

import { Loader2, ReceiptText, ScanBarcode, Search, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatMoney, formatNumber, formatQuantity } from '@/lib/utils';
import { createSale, searchSaleProducts, type CommandResult } from '../actions/sale-actions';
import { lineAmounts, totalsOf } from '../amounts';
import { DEFAULT_CUSTOMER, PAYMENT_LABEL, PAYMENT_METHODS } from '../labels';
import { SALE_ROUTES } from '../routes';
import type { PaymentMethod, SalePoint, SaleProduct } from '../types';

interface EditorLine {
  key: string;
  productId: string;
  sku: string;
  name: string;
  unitCode: string;
  available: number;
  taxRate: number;
  qty: string;
  price: string;
  discount: string;
}

const parseNum = (value: string) => {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

let seq = 0;

/** UC-S16 — Nova venda: produtos, preços, IVA e pagamento. O stock sai ao registar. */
export function SaleEditor({ points, initialPointId, currency }: { points: SalePoint[]; initialPointId: string; currency: string }) {
  const router = useRouter();
  const [pointId, setPointId] = useState(initialPointId);
  const [customerName, setCustomerName] = useState('');
  const [customerNif, setCustomerNif] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<EditorLine[]>([]);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<SaleProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);

  const point = points.find((p) => p.id === pointId);
  const shortfalls = result && !result.ok ? (result.shortfalls ?? []) : [];

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef(0);
  const onSearch = (value: string) => {
    setSearch(value);
    if (timer.current) clearTimeout(timer.current);
    const term = value.trim();
    const ticket = ++request.current;
    if (!pointId || term.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(() => {
      void searchSaleProducts({ stockPointId: pointId, search: term }).then((rows) => {
        if (ticket !== request.current) return;
        setResults(rows.filter((r) => r.active).slice(0, 8));
        setSearching(false);
      });
    }, 250);
  };

  const addProduct = (p: SaleProduct) => {
    if (!point) return;
    setLines((current) => {
      const existing = current.find((l) => l.productId === p.id);
      // leitura repetida do mesmo código soma uma unidade
      if (existing) return current.map((l) => (l === existing ? { ...l, qty: String(parseNum(l.qty) + 1) } : l));
      return [
        ...current,
        {
          key: `l${++seq}`,
          productId: p.id,
          sku: p.sku,
          name: p.name,
          unitCode: p.unitCode,
          available: p.available,
          taxRate: p.vatRate ?? point.taxRate,
          qty: '1',
          price: p.salePrice !== null ? String(p.salePrice) : '',
          discount: '',
        },
      ];
    });
    onSearch('');
    searchRef.current?.focus();
  };

  const onSearchKey = async (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const term = search.trim();
    if (!term || !pointId) return;
    const rows = results.length ? results : await searchSaleProducts({ stockPointId: pointId, search: term });
    const exact = rows.find((r) => r.barcodes.includes(term) || r.sku.toLowerCase() === term.toLowerCase());
    const pick = exact ?? (rows.length === 1 ? rows[0] : undefined);
    if (pick) addProduct(pick);
  };

  const changePoint = (id: string) => {
    setPointId(id);
    setLines([]);
    setResults([]);
    setSearch('');
    setResult(null);
  };

  const update = (key: string, changes: Partial<EditorLine>) => setLines((current) => current.map((l) => (l.key === key ? { ...l, ...changes } : l)));

  const pricesIncludeTax = point?.pricesIncludeTax ?? true;
  const computed = lines.map((l) => ({
    line: l,
    qty: parseNum(l.qty),
    price: l.price.trim() === '' ? null : parseNum(l.price),
    amounts: lineAmounts({ quantity: parseNum(l.qty), unitPrice: parseNum(l.price), discountPct: parseNum(l.discount), taxRate: l.taxRate }, pricesIncludeTax),
  }));
  const totals = totalsOf(computed.map((c) => c.amounts));
  const problems = computed.flatMap(({ line, qty, price }) => {
    const list: string[] = [];
    if (qty <= 0) list.push(`${line.name}: indique a quantidade`);
    else if (qty > line.available) list.push(`${line.name}: só há ${formatQuantity(line.available)} ${line.unitCode} disponível`);
    if (price === null || price < 0) list.push(`${line.name}: indique o preço`);
    const d = parseNum(line.discount);
    if (d < 0 || d > 100) list.push(`${line.name}: desconto entre 0 e 100%`);
    return list;
  });
  const canSubmit = !!point && lines.length > 0 && problems.length === 0 && !pending;
  const customer = customerName.trim() || DEFAULT_CUSTOMER;

  const submit = () => {
    setResult(null);
    startTransition(async () => {
      const outcome = await createSale({
        stockPointId: pointId,
        customerName: customerName.trim() || undefined,
        customerNif: customerNif.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        paymentMethod,
        notes: notes.trim() || undefined,
        lines: computed.map(({ line, qty, price }) => ({
          productId: line.productId,
          quantity: qty,
          unitPrice: price ?? 0,
          discountPct: parseNum(line.discount) || undefined,
        })),
      });
      setConfirmOpen(false);
      setResult(outcome);
      if (outcome.ok && outcome.id) router.push(`${SALE_ROUTES.detail(outcome.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
    });
  };

  return (
    <div className="space-y-5">
      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Dados da venda</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Ponto de venda" htmlFor="stockPointId" required>
            <Select id="stockPointId" value={pointId} onChange={(e) => changePoint(e.target.value)} required>
              <option value="" disabled>
                Escolha o ponto de stock
              </option>
              {points.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Forma de pagamento" htmlFor="paymentMethod" required>
            <Select id="paymentMethod" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_LABEL[m]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Cliente" htmlFor="customerName" hint={`Vazio = "${DEFAULT_CUSTOMER}"`}>
            <Input id="customerName" value={customerName} onChange={(e) => setCustomerName(e.target.value)} maxLength={150} placeholder={DEFAULT_CUSTOMER} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="NIF do cliente" htmlFor="customerNif">
              <Input id="customerNif" value={customerNif} onChange={(e) => setCustomerNif(e.target.value)} maxLength={30} />
            </Field>
            <Field label="Telefone" htmlFor="customerPhone">
              <Input id="customerPhone" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} maxLength={30} />
            </Field>
          </div>
          <Field label="Observações" htmlFor="notes" className="md:col-span-2">
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} rows={2} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Produtos</CardTitle>
          {point && (
            <span className="text-sm text-muted">
              Preços {point.pricesIncludeTax ? 'com' : 'sem'} IVA · IVA por omissão {formatNumber(point.taxRate, 2)}%
            </span>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <label htmlFor="product-search" className="sr-only">
              Adicionar produto
            </label>
            <Input
              id="product-search"
              ref={searchRef}
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              onKeyDown={onSearchKey}
              disabled={!pointId}
              placeholder={pointId ? 'Pesquisar por nome, SKU ou ler o código de barras (Enter)' : 'Escolha primeiro o ponto de venda'}
              className="pr-9 pl-9"
              autoComplete="off"
              role="combobox"
              aria-expanded={results.length > 0}
              aria-controls="product-results"
            />
            {searching ? (
              <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted" aria-hidden />
            ) : (
              <ScanBarcode className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
            )}
            {results.length > 0 && (
              <ul id="product-results" role="listbox" className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
                {results.map((r) => (
                  <li key={r.id} role="option" aria-selected={false}>
                    <button
                      type="button"
                      onClick={() => addProduct(r)}
                      disabled={r.available <= 0}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span>
                        <span className="font-medium">{r.name}</span> <span className="font-mono text-xs text-muted">{r.sku}</span>
                      </span>
                      <span className="text-right text-xs whitespace-nowrap tabular-nums">
                        <span className="block">{r.salePrice !== null ? formatMoney(r.salePrice, currency, 2) : 'Sem preço'}</span>
                        <span className={r.available > 0 ? 'text-muted' : 'text-status-out'}>
                          Disp. {formatQuantity(r.available)} {r.unitCode}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!searching && search.trim().length >= 2 && results.length === 0 && <p className="mt-1 text-xs text-muted">Nenhum produto ativo encontrado.</p>}
          </div>

          {lines.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
              Pesquise ou leia o código de barras para adicionar produtos.
            </p>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Produto</TH>
                  <TH className="text-right">Disponível</TH>
                  <TH>Quantidade</TH>
                  <TH>Preço unit.</TH>
                  <TH>Desc. %</TH>
                  <TH className="text-right">IVA</TH>
                  <TH className="text-right">Total</TH>
                  <TH className="w-10">
                    <span className="sr-only">Remover</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {computed.map(({ line: l, qty, price, amounts }) => {
                  const over = qty > l.available;
                  const shortfall = shortfalls.find((s) => s.productId === l.productId);
                  return (
                    <TR key={l.key} className="align-top">
                      <TD>
                        <p className="font-medium">{l.name}</p>
                        <p className="font-mono text-xs text-muted">{l.sku}</p>
                        {price === null && <p className="mt-1 text-xs text-status-low">Produto sem preço de venda: indique o preço.</p>}
                        {shortfall && (
                          <p className="mt-1 text-xs font-medium text-status-out">
                            Sem stock suficiente: pedido {formatQuantity(shortfall.requested)}, disponível {formatQuantity(shortfall.available)}
                          </p>
                        )}
                      </TD>
                      <TD className={cn('text-right tabular-nums', over && 'text-status-out')}>
                        {formatQuantity(l.available)} <span className="text-xs text-muted">{l.unitCode}</span>
                      </TD>
                      <TD>
                        <label htmlFor={`qty-${l.key}`} className="sr-only">
                          Quantidade de {l.name}
                        </label>
                        <Input
                          id={`qty-${l.key}`}
                          type="number"
                          min={0}
                          step="any"
                          inputMode="decimal"
                          value={l.qty}
                          onChange={(e) => update(l.key, { qty: e.target.value })}
                          className="w-24 text-right"
                          aria-invalid={over || qty <= 0}
                        />
                      </TD>
                      <TD>
                        <label htmlFor={`price-${l.key}`} className="sr-only">
                          Preço de {l.name}
                        </label>
                        <Input
                          id={`price-${l.key}`}
                          type="number"
                          min={0}
                          step="any"
                          inputMode="decimal"
                          value={l.price}
                          onChange={(e) => update(l.key, { price: e.target.value })}
                          className="w-32 text-right"
                          aria-invalid={price === null}
                        />
                      </TD>
                      <TD>
                        <label htmlFor={`disc-${l.key}`} className="sr-only">
                          Desconto de {l.name}
                        </label>
                        <Input
                          id={`disc-${l.key}`}
                          type="number"
                          min={0}
                          max={100}
                          step="any"
                          inputMode="decimal"
                          value={l.discount}
                          onChange={(e) => update(l.key, { discount: e.target.value })}
                          className="w-20 text-right"
                          placeholder="0"
                        />
                      </TD>
                      <TD className="text-right whitespace-nowrap tabular-nums">
                        {formatMoney(amounts.taxAmount, currency, 2)}
                        <p className="text-xs text-muted">{formatNumber(l.taxRate, 2)}%</p>
                      </TD>
                      <TD className="text-right font-medium whitespace-nowrap tabular-nums">{formatMoney(amounts.total, currency, 2)}</TD>
                      <TD>
                        <Button variant="ghost" size="icon" aria-label={`Remover ${l.name}`} onClick={() => setLines((c) => c.filter((x) => x.key !== l.key))}>
                          <Trash2 aria-hidden />
                        </Button>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}

          {lines.length > 0 && (
            <dl className="ml-auto grid max-w-sm grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {totals.discount > 0 && (
                <>
                  <dt className="text-muted">Descontos</dt>
                  <dd className="text-right tabular-nums">{formatMoney(totals.discount, currency, 2)}</dd>
                </>
              )}
              <dt className="text-muted">Valor sem IVA</dt>
              <dd className="text-right tabular-nums">{formatMoney(totals.netAmount, currency, 2)}</dd>
              <dt className="text-muted">IVA</dt>
              <dd className="text-right tabular-nums">{formatMoney(totals.taxAmount, currency, 2)}</dd>
              <dt className="text-base font-semibold">Total</dt>
              <dd className="text-right text-base font-semibold tabular-nums">{formatMoney(totals.total, currency, 2)}</dd>
            </dl>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {problems.length > 0 && <span className="text-sm text-status-out">{problems[0]}</span>}
        <Button variant="ghost" size="lg" onClick={() => router.back()} disabled={pending}>
          Voltar
        </Button>
        <Button size="lg" onClick={() => setConfirmOpen(true)} disabled={!canSubmit}>
          <ReceiptText aria-hidden /> Emitir fatura
        </Button>
      </div>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Emitir fatura"
        description="A fatura recebe o número seguinte da série e os produtos saem do stock de imediato. Só é possível desfazer anulando a fatura."
      >
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted">Ponto de venda</dt>
              <dd className="font-medium">{point?.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Cliente</dt>
              <dd className="font-medium">{customer}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Pagamento</dt>
              <dd className="font-medium">{PAYMENT_LABEL[paymentMethod]}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Total</dt>
              <dd className="font-semibold tabular-nums">{formatMoney(totals.total, currency, 2)}</dd>
            </div>
          </dl>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={pending}>
              Voltar
            </Button>
            <Button onClick={submit} disabled={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden /> : <ReceiptText aria-hidden />} Confirmar e emitir
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
