'use client';

import { ArrowRight, Loader2, ScanBarcode, Search, Send, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatMoney, formatQuantity } from '@/lib/utils';
import { saveTransfer, searchTransferProducts, type CommandResult } from '../actions/transfer-actions';
import { TRANSFER_ROUTES } from '../routes';
import { type EditorInitial, type EditorLine, lineFromCandidate } from '../editor-lines';
import type { ProductCandidate, TransferPointRef, TransferPriority } from '../types';

interface TransferEditorProps {
  origins: TransferPointRef[];
  destinations: TransferPointRef[];
  initial: EditorInitial;
  currency: string;
  notice?: string;
}

function groupByUnit(points: TransferPointRef[]) {
  const groups = new Map<string, { label: string; points: TransferPointRef[] }>();
  for (const p of points) {
    const group = groups.get(p.businessUnitId) ?? { label: `${p.businessUnitName} (${p.businessUnitCode})`, points: [] };
    group.points.push(p);
    groups.set(p.businessUnitId, group);
  }
  return [...groups.values()];
}

function baseQty(line: EditorLine): number {
  const n = Number(line.qty.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * line.factor * 1000) / 1000 : 0;
}

/** Avisos não bloqueantes por linha (UC-T02 3.3 e regra 4.2). */
function lineWarnings(line: EditorLine): { tone: 'out' | 'low'; text: string }[] {
  const qty = baseQty(line);
  const warnings: { tone: 'out' | 'low'; text: string }[] = [];
  if (qty <= 0) return warnings;
  if (line.available !== null && qty > line.available + 1e-9) {
    warnings.push({ tone: 'out', text: `Excede o disponível na origem (${formatQuantity(line.available)} ${line.unitCode})` });
  }
  if (line.origin && line.origin.minStock > 0 && line.origin.quantity - qty < line.origin.minStock) {
    warnings.push({ tone: 'low', text: `A origem fica abaixo do mínimo (${formatQuantity(line.origin.minStock)})` });
  }
  if (line.destination?.maxStock != null && line.destination.quantity + qty > line.destination.maxStock) {
    warnings.push({ tone: 'low', text: `O destino ultrapassa o máximo (${formatQuantity(line.destination.maxStock)})` });
  }
  return warnings;
}

/** UC-T02 — Criar / editar remessa. */
export function TransferEditor({ origins, destinations, initial, currency, notice }: TransferEditorProps) {
  const router = useRouter();
  const [originId, setOriginId] = useState(initial.originStockPointId);
  const [destinationId, setDestinationId] = useState(initial.destinationStockPointId);
  const [priority, setPriority] = useState<TransferPriority>(initial.priority);
  const [shipDate, setShipDate] = useState(initial.expectedShipDate);
  const [arrivalDate, setArrivalDate] = useState(initial.expectedArrivalDate);
  const [notes, setNotes] = useState(initial.notes);
  const [lines, setLines] = useState<EditorLine[]>(initial.lines);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<ProductCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);
  const firstRender = useRef(true);

  const origin = origins.find((p) => p.id === originId);
  const destination = destinations.find((p) => p.id === destinationId);
  const interUnit = !!origin && !!destination && origin.businessUnitId !== destination.businessUnitId;
  const destinationGroups = useMemo(() => groupByUnit(destinations.filter((d) => d.id !== originId)), [destinations, originId]);
  const shortfalls = result && !result.ok ? (result.shortfalls ?? []) : [];

  // Ao mudar origem/destino, atualiza o stock das linhas já escolhidas.
  const productIdsKey = lines.map((l) => l.productId).join(',');
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!originId || !productIdsKey) return;
    let cancelled = false;
    void searchTransferProducts({ originStockPointId: originId, destinationStockPointId: destinationId || undefined, productIds: productIdsKey.split(',') }).then(
      (rows) => {
        if (cancelled) return;
        const byId = new Map(rows.map((r) => [r.id, r]));
        setLines((current) =>
          current.map((l) => {
            const c = byId.get(l.productId);
            return c ? { ...l, available: c.available, origin: c.origin, destination: c.destination } : { ...l, available: 0, origin: null, destination: null };
          }),
        );
      },
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando mudam os pontos
  }, [originId, destinationId]);

  // Pesquisa com atraso (nome, SKU ou código de barras).
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef(0);
  const onSearch = (value: string) => {
    setSearch(value);
    if (timer.current) clearTimeout(timer.current);
    const term = value.trim();
    const ticket = ++request.current;
    if (!originId || term.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(() => {
      void searchTransferProducts({ originStockPointId: originId, destinationStockPointId: destinationId || undefined, search: term }).then((rows) => {
        if (ticket !== request.current) return;
        setResults(rows.slice(0, 8));
        setSearching(false);
      });
    }, 250);
  };

  const addCandidate = (c: ProductCandidate) => {
    setLines((current) => {
      const existing = current.find((l) => l.productId === c.id && !l.lotNumber);
      if (existing) {
        // leitura repetida do mesmo código soma uma unidade
        const n = Number(existing.qty.replace(',', '.')) || 0;
        return current.map((l) => (l === existing ? { ...l, qty: String(n + 1) } : l));
      }
      return [...current, lineFromCandidate(c, '1')];
    });
    onSearch('');
    searchRef.current?.focus();
  };

  const onSearchKey = async (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const term = search.trim();
    if (!term || !originId) return;
    const rows = results.length ? results : await searchTransferProducts({ originStockPointId: originId, destinationStockPointId: destinationId || undefined, search: term });
    const exact = rows.find((r) => r.barcodes.includes(term) || r.sku.toLowerCase() === term.toLowerCase());
    const pick = exact ?? (rows.length === 1 ? rows[0] : undefined);
    if (pick) addCandidate(pick);
  };

  const update = (key: string, changes: Partial<EditorLine>) => setLines((current) => current.map((l) => (l.key === key ? { ...l, ...changes } : l)));

  const totals = lines.reduce(
    (acc, l) => {
      const q = baseQty(l);
      return { qty: acc.qty + q, value: acc.value + q * l.costPrice };
    },
    { qty: 0, value: 0 },
  );

  const submit = (submitNow: boolean) => {
    setResult(null);
    startTransition(async () => {
      const outcome = await saveTransfer({
        id: initial.id,
        originStockPointId: originId,
        destinationStockPointId: destinationId,
        priority,
        expectedShipDate: shipDate || undefined,
        expectedArrivalDate: arrivalDate || undefined,
        notes: notes.trim() || undefined,
        submit: submitNow,
        lines: lines.map((l) => ({
          productId: l.productId,
          quantity: baseQty(l),
          lotNumber: l.lotNumber.trim() || undefined,
          notes: l.notes.trim() || undefined,
        })),
      });
      setResult(outcome);
      if (outcome.ok && outcome.id) {
        router.push(`${TRANSFER_ROUTES.detail(outcome.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
      }
    });
  };

  return (
    <div className="space-y-5">
      {notice && !result && <Alert tone="info">{notice}</Alert>}
      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Origem e destino</CardTitle>
          {interUnit && <Badge tone="info">Entre Unidades de Negócio — requer aceitação do destino</Badge>}
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[1fr_auto_1fr]">
          <Field label="Ponto de origem" htmlFor="originStockPointId" required error={result && !result.ok ? result.fieldErrors?.originStockPointId : undefined}>
            <Select id="originStockPointId" value={originId} onChange={(e) => setOriginId(e.target.value)} required>
              <option value="" disabled>
                Escolha a origem
              </option>
              {groupByUnit(origins).map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.points.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </Field>
          <ArrowRight className="hidden size-5 self-center text-muted md:mt-6 md:block" aria-hidden />
          <Field
            label="Ponto de destino"
            htmlFor="destinationStockPointId"
            required
            error={result && !result.ok ? result.fieldErrors?.destinationStockPointId : undefined}
          >
            <Select id="destinationStockPointId" value={destinationId} onChange={(e) => setDestinationId(e.target.value)} required>
              <option value="" disabled>
                Escolha o destino
              </option>
              {destinationGroups.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.points.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-3 md:col-span-3">
            <Field label="Prioridade" htmlFor="priority">
              <Select id="priority" value={priority} onChange={(e) => setPriority(e.target.value === 'URGENT' ? 'URGENT' : 'NORMAL')}>
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgente</option>
              </Select>
            </Field>
            <Field label="Expedição prevista" htmlFor="expectedShipDate">
              <Input id="expectedShipDate" type="date" value={shipDate} onChange={(e) => setShipDate(e.target.value)} />
            </Field>
            <Field label="Chegada prevista" htmlFor="expectedArrivalDate">
              <Input id="expectedArrivalDate" type="date" value={arrivalDate} min={shipDate || undefined} onChange={(e) => setArrivalDate(e.target.value)} />
            </Field>
          </div>
          <Field label="Observações" htmlFor="notes" className="md:col-span-3">
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} placeholder="Instruções para a expedição ou para o destino" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Produtos</CardTitle>
          <span className="text-sm text-muted">
            {lines.length} linha(s) · {formatQuantity(totals.qty)} un. · {formatMoney(totals.value, currency)}
          </span>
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
              disabled={!originId}
              placeholder={originId ? 'Pesquisar por nome, SKU ou ler o código de barras (Enter)' : 'Escolha primeiro a origem'}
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
                      onClick={() => addCandidate(r)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-surface-muted"
                    >
                      <span>
                        <span className="font-medium">{r.name}</span> <span className="font-mono text-xs text-muted">{r.sku}</span>
                      </span>
                      <span className={cn('text-xs whitespace-nowrap tabular-nums', r.available > 0 ? 'text-muted' : 'text-status-out')}>
                        Disp. {formatQuantity(r.available)} {r.unitCode}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!searching && search.trim().length >= 2 && results.length === 0 && (
              <p className="mt-1 text-xs text-muted">Nenhum produto ativo encontrado.</p>
            )}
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
                  <TH className="text-right">Disponível origem</TH>
                  <TH className="text-right">Stock destino</TH>
                  <TH>Quantidade</TH>
                  <TH>Lote</TH>
                  <TH>Notas</TH>
                  <TH className="w-10">
                    <span className="sr-only">Remover</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {lines.map((l) => {
                  const warnings = lineWarnings(l);
                  const shortfall = shortfalls.find((s) => s.productId === l.productId);
                  return (
                    <TR key={l.key} className="align-top">
                      <TD>
                        <p className="font-medium">{l.name}</p>
                        <p className="font-mono text-xs text-muted">{l.sku}</p>
                        {warnings.map((w) => (
                          <p key={w.text} className={cn('mt-1 text-xs', w.tone === 'out' ? 'text-status-out' : 'text-status-low')}>
                            {w.text}
                          </p>
                        ))}
                        {shortfall && (
                          <p className="mt-1 text-xs font-medium text-status-out">
                            Sem stock suficiente: pedido {formatQuantity(shortfall.requested)}, disponível {formatQuantity(shortfall.available)}
                          </p>
                        )}
                      </TD>
                      <TD className="text-right tabular-nums">
                        {l.available === null ? '—' : formatQuantity(l.available)}
                        {l.origin && l.origin.reserved > 0 && <p className="text-xs text-muted">{formatQuantity(l.origin.reserved)} reservado</p>}
                      </TD>
                      <TD className="text-right tabular-nums">
                        {l.destination ? formatQuantity(l.destination.quantity) : '—'}
                        {l.destination && (l.destination.minStock > 0 || l.destination.maxStock !== null) && (
                          <p className="text-xs text-muted">
                            mín. {formatQuantity(l.destination.minStock)}
                            {l.destination.maxStock !== null && ` · máx. ${formatQuantity(l.destination.maxStock)}`}
                          </p>
                        )}
                      </TD>
                      <TD>
                        <div className="flex items-center gap-1.5">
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
                            aria-invalid={warnings.some((w) => w.tone === 'out') || !!shortfall}
                          />
                          {l.packagings.length > 0 ? (
                            <>
                              <label htmlFor={`pack-${l.key}`} className="sr-only">
                                Embalagem
                              </label>
                              <Select
                                id={`pack-${l.key}`}
                                className="w-auto"
                                value={String(l.factor)}
                                onChange={(e) => update(l.key, { factor: Number(e.target.value) || 1 })}
                              >
                                <option value="1">{l.unitCode}</option>
                                {l.packagings.map((p) => (
                                  <option key={p.name} value={p.factor}>
                                    {p.name} ({formatQuantity(p.factor)})
                                  </option>
                                ))}
                              </Select>
                            </>
                          ) : (
                            <span className="text-xs text-muted">{l.unitCode}</span>
                          )}
                        </div>
                        {l.factor !== 1 && baseQty(l) > 0 && (
                          <p className="mt-1 text-xs text-muted">
                            = {formatQuantity(baseQty(l))} {l.unitCode}
                          </p>
                        )}
                      </TD>
                      <TD>
                        {l.tracksExpiry ? (
                          <>
                            <label htmlFor={`lot-${l.key}`} className="sr-only">
                              Lote de {l.name}
                            </label>
                            <Input
                              id={`lot-${l.key}`}
                              value={l.lotNumber}
                              onChange={(e) => update(l.key, { lotNumber: e.target.value })}
                              placeholder="FEFO automático"
                              className="w-36"
                              maxLength={60}
                            />
                          </>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </TD>
                      <TD>
                        <label htmlFor={`notes-${l.key}`} className="sr-only">
                          Notas de {l.name}
                        </label>
                        <Input id={`notes-${l.key}`} value={l.notes} onChange={(e) => update(l.key, { notes: e.target.value })} maxLength={250} className="min-w-40" />
                      </TD>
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
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" size="lg" onClick={() => router.back()} disabled={pending}>
          Voltar
        </Button>
        <Button variant="secondary" size="lg" onClick={() => submit(false)} disabled={pending || !originId || !destinationId || lines.length === 0}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          Guardar rascunho
        </Button>
        <Button size="lg" onClick={() => submit(true)} disabled={pending || !originId || !destinationId || lines.length === 0}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          Submeter
        </Button>
      </div>
    </div>
  );
}
