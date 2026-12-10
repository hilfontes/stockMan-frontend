'use client';

import { CheckCircle2, Loader2, PackagePlus, Save, ScanBarcode, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Checkbox, Input } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import type { CatalogProduct } from '@/features/transfers/actions/transfer-actions';
import { ProductPicker } from '@/features/transfers/components/ProductPicker';
import { cn, formatDate, formatQuantity } from '@/lib/utils';
import { addInventoryLine, closeInventoryCount, saveInventoryCounts, type InventoryCommandResult } from '../actions/inventory-actions';
import { parseQty, qtyText } from '../format';
import { UNCOUNTED_LABEL } from '../labels';
import type { InventoryDetail, InventoryLine, UncountedPolicy } from '../types';

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** UC-S08 5 — contagem no ecrã ou em telemóvel com leitor de código de barras. */
export function CountPanel({ detail }: { detail: InventoryDetail }) {
  const router = useRouter();
  const id = detail.inventory.id;
  const canClose = detail.actions.includes('CLOSE_COUNT');
  const canAdd = detail.actions.includes('ADD_LINE');
  const canCount = detail.actions.includes('COUNT');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [onlyPending, setOnlyPending] = useState(false);
  const [onlyRecount, setOnlyRecount] = useState(detail.recountMode);
  const [scan, setScan] = useState('');
  const [askQty, setAskQty] = useState(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [scanMessage, setScanMessage] = useState<{ tone: 'error' | 'success' | 'info'; text: string } | null>(null);
  const [choice, setChoice] = useState<{ code: string; lines: InventoryLine[] } | null>(null);
  const [qtyPrompt, setQtyPrompt] = useState<{ line: InventoryLine; value: string } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [policy, setPolicy] = useState<UncountedPolicy>('KEEP_SYSTEM');
  const [result, setResult] = useState<InventoryCommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const scanRef = useRef<HTMLInputElement>(null);

  const valueOf = (l: InventoryLine) => drafts[l.id] ?? qtyText(l.countedQty);
  const dirty = detail.lines.filter((l) => l.editable && drafts[l.id] !== undefined && parseQty(drafts[l.id]!) !== l.countedQty);
  const invalid = dirty.filter((l) => parseQty(drafts[l.id]!) === undefined);
  const counted = detail.lines.filter((l) => parseQty(valueOf(l)) !== null && parseQty(valueOf(l)) !== undefined).length;
  const pct = detail.lines.length ? Math.round((counted / detail.lines.length) * 100) : 0;
  const uncounted = detail.lines.length - counted;

  const visible = useMemo(() => {
    const term = norm(search.trim());
    return detail.lines.filter((l) => {
      if (onlyRecount && detail.recountMode && !l.recount) return false;
      if (onlyPending && parseQty(drafts[l.id] ?? qtyText(l.countedQty)) !== null) return false;
      if (!term) return true;
      return [l.product.name, l.product.sku, l.lotNumber ?? '', ...l.product.barcodes].some((v) => norm(v).includes(term));
    });
  }, [detail.lines, detail.recountMode, drafts, onlyPending, onlyRecount, search]);

  const addTo = (line: InventoryLine, amount: number) => {
    const current = parseQty(valueOf(line)) ?? 0;
    const next = Math.round((current + amount) * 1000) / 1000;
    setDrafts((d) => ({ ...d, [line.id]: qtyText(next) }));
    setLastScanned(line.id);
    setScanMessage({ tone: 'success', text: `${line.product.name}${line.lotNumber ? ` · lote ${line.lotNumber}` : ''}: ${formatQuantity(next)} ${line.product.unitCode}` });
    requestAnimationFrame(() => document.getElementById(`line-${line.id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  const apply = (line: InventoryLine) => {
    if (askQty) setQtyPrompt({ line, value: '' });
    else addTo(line, 1);
  };

  /** Leitura por código de barras ou SKU: soma 1 (ou pede a quantidade). */
  const onScan = () => {
    const code = scan.trim();
    setScan('');
    if (!code) return;
    const key = code.toLowerCase();
    const matches = detail.lines.filter((l) => l.product.barcodes.some((b) => b.toLowerCase() === key) || l.product.sku.toLowerCase() === key);
    const editable = matches.filter((l) => l.editable);
    if (!matches.length) {
      setScanMessage({ tone: 'error', text: `O código "${code}" não corresponde a nenhuma linha deste inventário.${canAdd ? ' Use "Produto não previsto" para o adicionar.' : ''}` });
      return;
    }
    if (!editable.length) {
      setScanMessage({ tone: 'error', text: `"${matches[0]!.product.name}" não está marcado para recontagem.` });
      return;
    }
    if (editable.length === 1) apply(editable[0]!);
    else setChoice({ code, lines: editable });
  };

  const save = (then?: () => void) =>
    startTransition(async () => {
      if (invalid.length) {
        setResult({ ok: false, error: `Quantidade inválida em ${invalid.length} linha(s). Use números positivos (vírgula decimal).` });
        return;
      }
      if (dirty.length) {
        const outcome = await saveInventoryCounts(
          id,
          dirty.map((l) => ({ lineId: l.id, countedQty: parseQty(drafts[l.id]!) as number | null })),
        );
        setResult(outcome);
        if (!outcome.ok) return;
        setDrafts({});
        router.refresh();
      }
      then?.();
    });

  const closeCount = () =>
    save(() =>
      startTransition(async () => {
        const outcome = await closeInventoryCount(id, policy);
        setResult(outcome);
        if (outcome.ok) {
          setCloseOpen(false);
          router.refresh();
        }
      }),
    );

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{detail.recountMode ? 'Recontagem' : 'Contagem'}</CardTitle>
          <p className="mt-0.5 text-sm text-muted">
            {counted} de {detail.lines.length} linha(s) contada(s)
            {!detail.systemVisible && ' · contagem às cegas'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAdd && (
            <Button variant="secondary" onClick={() => setAddOpen(true)}>
              <PackagePlus aria-hidden /> Produto não previsto
            </Button>
          )}
          {canCount && (
            <Button variant="secondary" onClick={() => save()} disabled={pending || dirty.length === 0}>
              {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />} Guardar{dirty.length ? ` (${dirty.length})` : ''}
            </Button>
          )}
          {canClose && (
            <Button onClick={() => setCloseOpen(true)} disabled={pending}>
              <CheckCircle2 aria-hidden /> Concluir Contagem
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da contagem">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>

        {detail.recountMode && <Alert tone="info">Recontagem em curso: só as linhas marcadas podem ser alteradas.</Alert>}
        {result && !closeOpen && !addOpen && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}

        {canCount && (
          <div className="space-y-2 rounded-lg border border-border bg-surface-muted/40 p-3">
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                onScan();
              }}
            >
              <div className="relative min-w-60 flex-1">
                <ScanBarcode className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
                <label htmlFor="inv-scan" className="sr-only">
                  Código de barras ou SKU
                </label>
                <Input
                  id="inv-scan"
                  ref={scanRef}
                  value={scan}
                  onChange={(e) => setScan(e.target.value)}
                  placeholder="Ler código de barras ou escrever o SKU e Enter"
                  className="h-11 pl-9 text-base"
                  autoComplete="off"
                  inputMode="text"
                  enterKeyHint="go"
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={askQty} onChange={(e) => setAskQty(e.target.checked)} />
                Pedir quantidade a cada leitura
              </label>
            </form>
            {scanMessage && (
              <p role="status" className={cn('text-sm', scanMessage.tone === 'error' ? 'text-status-out' : scanMessage.tone === 'success' ? 'text-status-ok' : 'text-muted')}>
                {scanMessage.text}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <label htmlFor="inv-line-search" className="sr-only">
              Pesquisar linhas
            </label>
            <Input id="inv-line-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Produto, SKU ou lote" className="pl-9" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} />
            Só por contar
          </label>
          {detail.recountMode && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={onlyRecount} onChange={(e) => setOnlyRecount(e.target.checked)} />
              Só recontagem
            </label>
          )}
          <span className="text-xs text-muted">{visible.length} linha(s)</span>
        </div>
      </CardContent>

      <Table>
        <THead>
          <tr>
            <TH className="w-10">#</TH>
            <TH>Produto</TH>
            <TH>Lote / Validade</TH>
            {detail.systemVisible && <TH className="text-right">Sistema</TH>}
            <TH className="w-40 text-right">Contado</TH>
            <TH className="hidden md:table-cell">Contado por</TH>
          </tr>
        </THead>
        <TBody>
          {visible.map((l) => {
            const value = valueOf(l);
            const parsed = parseQty(value);
            const changed = drafts[l.id] !== undefined && parsed !== l.countedQty;
            return (
              <TR key={l.id} id={`line-${l.id}`} className={cn(lastScanned === l.id && 'bg-primary-soft', !l.editable && 'opacity-70')}>
                <TD className="text-muted tabular-nums">{l.lineNo}</TD>
                <TD>
                  <p className="font-medium">{l.product.name}</p>
                  <p className="text-xs text-muted">
                    <span className="font-mono">{l.product.sku}</span> · {l.product.categoryName}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {l.unexpected && <Badge tone="excess">Não previsto</Badge>}
                    {l.recount && <Badge tone="watch">Recontagem {l.recountNo}</Badge>}
                  </div>
                </TD>
                <TD className="whitespace-nowrap">{l.lotNumber ? `${l.lotNumber} · ${formatDate(l.expiryDate)}` : l.product.tracksExpiry ? 'Sem lote' : '—'}</TD>
                {detail.systemVisible && (
                  <TD className="text-right tabular-nums">
                    {l.systemQty === null ? '—' : formatQuantity(l.systemQty)} <span className="text-xs text-muted">{l.product.unitCode}</span>
                  </TD>
                )}
                <TD className="text-right">
                  <label htmlFor={`qty-${l.id}`} className="sr-only">
                    Quantidade contada de {l.product.name}
                  </label>
                  <Input
                    id={`qty-${l.id}`}
                    inputMode="decimal"
                    value={value}
                    disabled={!l.editable}
                    onChange={(e) => setDrafts((d) => ({ ...d, [l.id]: e.target.value }))}
                    onFocus={(e) => e.currentTarget.select()}
                    aria-invalid={parsed === undefined}
                    placeholder="—"
                    className={cn('h-10 w-28 text-right text-base tabular-nums', changed && 'border-primary')}
                  />
                </TD>
                <TD className="hidden text-xs text-muted md:table-cell">{l.countedBy ? l.countedBy.name : '—'}</TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
      {visible.length === 0 && <p className="p-6 text-center text-sm text-muted">Nenhuma linha corresponde aos filtros.</p>}

      {canCount && dirty.length > 0 && (
        <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-border bg-surface p-3">
          <span className="text-sm text-muted">{dirty.length} alteração(ões) por guardar</span>
          <Button onClick={() => save()} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />} Guardar contagens
          </Button>
        </div>
      )}

      <Dialog open={choice !== null} onClose={() => setChoice(null)} title="Escolha o lote" description={`O código ${choice?.code ?? ''} tem várias linhas por lote.`}>
        <ul className="divide-y divide-border rounded-lg border border-border">
          {choice?.lines.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left text-sm hover:bg-surface-muted"
                onClick={() => {
                  setChoice(null);
                  apply(l);
                }}
              >
                <span>
                  {l.lotNumber ? `Lote ${l.lotNumber} · validade ${formatDate(l.expiryDate)}` : 'Sem lote'}
                  <span className="block text-xs text-muted">{l.product.name}</span>
                </span>
                <span className="tabular-nums">{valueOf(l) || '—'}</span>
              </button>
            </li>
          ))}
        </ul>
      </Dialog>

      <Dialog open={qtyPrompt !== null} onClose={() => setQtyPrompt(null)} title="Quantidade lida" description={qtyPrompt ? `${qtyPrompt.line.product.name}${qtyPrompt.line.lotNumber ? ` · lote ${qtyPrompt.line.lotNumber}` : ''}` : undefined}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const n = qtyPrompt ? parseQty(qtyPrompt.value) : null;
            if (qtyPrompt && typeof n === 'number') addTo(qtyPrompt.line, n);
            setQtyPrompt(null);
            scanRef.current?.focus();
          }}
        >
          <Field label="Quantidade a somar" htmlFor="inv-scan-qty">
            <Input
              id="inv-scan-qty"
              inputMode="decimal"
              autoFocus
              value={qtyPrompt?.value ?? ''}
              onChange={(e) => setQtyPrompt((p) => (p ? { ...p, value: e.target.value } : p))}
              className="h-11 text-base"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setQtyPrompt(null)}>
              Cancelar
            </Button>
            <Button type="submit">Somar</Button>
          </div>
        </form>
      </Dialog>

      {canAdd && (
        <AddLineDialog
          open={addOpen}
          onClose={() => setAddOpen(false)}
          onAdded={(message) => {
            setAddOpen(false);
            setResult({ ok: true, message });
            router.refresh();
          }}
          inventoryId={id}
        />
      )}

      <Dialog open={closeOpen} onClose={() => setCloseOpen(false)} title="Concluir contagem" description="O inventário passa a Em Revisão, com o apuramento das diferenças.">
        <div className="space-y-4">
          {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
          {dirty.length > 0 && <Alert tone="info">As {dirty.length} alteração(ões) por guardar são guardadas antes de concluir.</Alert>}
          {uncounted > 0 ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">
                {uncounted} linha(s) sem contagem — como tratar?
              </legend>
              {(['KEEP_SYSTEM', 'ZERO'] as UncountedPolicy[]).map((p) => (
                <label key={p} className="flex items-start gap-2 text-sm">
                  <input type="radio" name="uncounted" className="mt-1 accent-[var(--primary)]" checked={policy === p} onChange={() => setPolicy(p)} />
                  <span>
                    {UNCOUNTED_LABEL[p]}
                    <span className="block text-xs text-muted">
                      {p === 'KEEP_SYSTEM' ? 'Por omissão: a linha não gera diferença.' : 'A linha gera uma saída de todo o stock do sistema.'}
                    </span>
                  </span>
                </label>
              ))}
              {policy === 'KEEP_SYSTEM' && <p className="text-xs text-status-low">Atenção: as linhas não contadas serão consideradas iguais ao sistema.</p>}
            </fieldset>
          ) : (
            <p className="text-sm">Todas as linhas foram contadas.</p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCloseOpen(false)}>
              Voltar
            </Button>
            <Button onClick={closeCount} disabled={pending || invalid.length > 0}>
              {pending && <Loader2 className="animate-spin" aria-hidden />} Concluir Contagem
            </Button>
          </div>
        </div>
      </Dialog>
    </Card>
  );
}

/** 5.3 — produto encontrado não previsto na lista (com lote e validade se controlar validade). */
function AddLineDialog({ open, onClose, onAdded, inventoryId }: { open: boolean; onClose: () => void; onAdded: (message: string) => void; inventoryId: string }) {
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [lotNumber, setLotNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [qty, setQty] = useState('');
  const [result, setResult] = useState<InventoryCommandResult | null>(null);
  const [pending, startTransition] = useTransition();

  const reset = () => {
    setProduct(null);
    setLotNumber('');
    setExpiryDate('');
    setQty('');
    setResult(null);
  };

  const submit = () =>
    startTransition(async () => {
      if (!product) return;
      const parsed = parseQty(qty);
      if (parsed === undefined) {
        setResult({ ok: false, error: 'Quantidade inválida' });
        return;
      }
      const outcome = await addInventoryLine(inventoryId, {
        productId: product.id,
        lotNumber: product.tracksExpiry ? lotNumber.trim() || undefined : undefined,
        expiryDate: product.tracksExpiry ? expiryDate || undefined : undefined,
        countedQty: parsed ?? undefined,
      });
      setResult(outcome);
      if (outcome.ok) {
        reset();
        onAdded(`${product.name} adicionado à contagem`);
      }
    });

  return (
    <Dialog
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Produto não previsto"
      description="Produto encontrado no ponto que não está na lista. A quantidade do sistema é fixada no momento em que é adicionado."
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
        {product ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm">
            <span>
              <span className="font-medium">{product.name}</span> <span className="font-mono text-xs text-muted">{product.sku}</span>
            </span>
            <Button variant="ghost" size="sm" onClick={() => setProduct(null)}>
              Trocar
            </Button>
          </div>
        ) : (
          <ProductPicker onPick={setProduct} label="Pesquisar produto" />
        )}
        {product?.tracksExpiry && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Lote" htmlFor="add-lot" required>
              <Input id="add-lot" value={lotNumber} maxLength={60} onChange={(e) => setLotNumber(e.target.value)} required />
            </Field>
            <Field label="Validade" htmlFor="add-expiry" required>
              <Input id="add-expiry" type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} required />
            </Field>
          </div>
        )}
        <Field label="Quantidade contada" htmlFor="add-qty" hint="Pode deixar em branco e registar depois na tabela.">
          <Input id="add-qty" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} className="max-w-40" />
        </Field>
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={pending || !product}>
            {pending && <Loader2 className="animate-spin" aria-hidden />} Adicionar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
