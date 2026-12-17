'use client';

import { ArrowLeft, Loader2, ScanBarcode, Search, Send, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatQuantity } from '@/lib/utils';
import type { CommandResult } from '@/features/transfers/actions/transfer-actions';
import { saveRequisition, searchRequisitionProducts } from '../actions/requisition-actions';
import { baseQty, lineFromCandidate, type RequisitionEditorInitial, type RequisitionEditorLine } from '../editor-lines';
import { REQUISITION_ROUTES } from '../routes';
import type { RequisitionPointOption, RequisitionPriority, RequisitionProductCandidate, SupplyingAvailability } from '../types';

interface RequisitionEditorProps {
  requesting: RequisitionPointOption[];
  supplying: RequisitionPointOption[];
  initial: RequisitionEditorInitial;
  notice?: string;
}

function groupByUnit(points: RequisitionPointOption[]) {
  const groups = new Map<string, { label: string; points: RequisitionPointOption[] }>();
  for (const p of points) {
    const group = groups.get(p.businessUnitId) ?? { label: `${p.businessUnitName} (${p.businessUnitCode})`, points: [] };
    group.points.push(p);
    groups.set(p.businessUnitId, group);
  }
  return [...groups.values()];
}

/** Passo 2.2 — disponibilidade no fornecedor: quantidade com acesso ao ponto ou se a UN o permitir; senão Disponível/Indisponível. */
export function SupplyingAvailabilityCell({ availability, unitCode, requested = 0 }: { availability: SupplyingAvailability | null; unitCode: string; requested?: number }) {
  if (!availability) return <span className="text-muted">—</span>;
  if (!availability.detailed) {
    return <Badge tone={availability.inStock ? 'ok' : 'out'}>{availability.inStock ? 'Disponível' : 'Indisponível'}</Badge>;
  }
  const short = requested > availability.available + 1e-9;
  return (
    <span className={cn('tabular-nums', (short || availability.available <= 0) && 'text-status-out')}>
      {formatQuantity(availability.available)} <span className="text-xs text-muted">{unitCode}</span>
      {availability.reserved > 0 && <span className="block text-xs text-muted">{formatQuantity(availability.reserved)} reservado</span>}
    </span>
  );
}

/** UC-T09 1–4 — Criar / editar requisição interna. */
export function RequisitionEditor({ requesting, supplying, initial, notice }: RequisitionEditorProps) {
  const router = useRouter();
  const [requestingId, setRequestingId] = useState(initial.requestingStockPointId);
  const [supplyingId, setSupplyingId] = useState(initial.supplyingStockPointId);
  const [priority, setPriority] = useState<RequisitionPriority>(initial.priority);
  const [neededBy, setNeededBy] = useState(initial.neededBy);
  const [justification, setJustification] = useState(initial.justification);
  const [lines, setLines] = useState<RequisitionEditorLine[]>(initial.lines);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<RequisitionProductCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);
  const firstRender = useRef(true);

  const requestingPoint = requesting.find((p) => p.id === requestingId);
  const supplyingPoint = supplying.find((p) => p.id === supplyingId);
  const interUnit = !!requestingPoint && !!supplyingPoint && requestingPoint.businessUnitId !== supplyingPoint.businessUnitId;
  const supplyingGroups = useMemo(() => groupByUnit(supplying.filter((p) => p.id !== requestingId)), [supplying, requestingId]);
  const fieldErrors = result && !result.ok ? result.fieldErrors : undefined;
  const today = new Date().toISOString().slice(0, 10);

  // Ao mudar os pontos, atualiza a disponibilidade das linhas já escolhidas.
  const productIdsKey = lines.map((l) => l.productId).join(',');
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!supplyingId || !productIdsKey) return;
    let cancelled = false;
    void searchRequisitionProducts({
      supplyingStockPointId: supplyingId,
      requestingStockPointId: requestingId || undefined,
      productIds: productIdsKey.split(','),
    }).then((rows) => {
      if (cancelled) return;
      const byId = new Map(rows.map((r) => [r.id, r]));
      setLines((current) =>
        current.map((l) => {
          const c = byId.get(l.productId);
          return c ? { ...l, supplying: c.supplying, requesting: c.requesting } : { ...l, supplying: null, requesting: null };
        }),
      );
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando mudam os pontos
  }, [supplyingId, requestingId]);

  // Pesquisa com atraso (nome, SKU ou código de barras).
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef(0);
  const onSearch = (value: string) => {
    setSearch(value);
    if (timer.current) clearTimeout(timer.current);
    const term = value.trim();
    const ticket = ++request.current;
    if (!supplyingId || term.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(() => {
      void searchRequisitionProducts({ supplyingStockPointId: supplyingId, requestingStockPointId: requestingId || undefined, search: term }).then((rows) => {
        if (ticket !== request.current) return;
        setResults(rows.slice(0, 8));
        setSearching(false);
      });
    }, 250);
  };

  const addCandidate = (c: RequisitionProductCandidate) => {
    setLines((current) => {
      const existing = current.find((l) => l.productId === c.id);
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
    if (!term || !supplyingId) return;
    const rows = results.length
      ? results
      : await searchRequisitionProducts({ supplyingStockPointId: supplyingId, requestingStockPointId: requestingId || undefined, search: term });
    const exact = rows.find((r) => r.barcodes.includes(term) || r.sku.toLowerCase() === term.toLowerCase());
    const pick = exact ?? (rows.length === 1 ? rows[0] : undefined);
    if (pick) addCandidate(pick);
  };

  const update = (key: string, changes: Partial<RequisitionEditorLine>) => setLines((current) => current.map((l) => (l.key === key ? { ...l, ...changes } : l)));
  const totalQty = lines.reduce((acc, l) => acc + baseQty(l), 0);
  const invalidLines = lines.some((l) => baseQty(l) <= 0);

  const submit = (submitNow: boolean) => {
    setResult(null);
    startTransition(async () => {
      const outcome = await saveRequisition({
        id: initial.id,
        requestingStockPointId: requestingId,
        supplyingStockPointId: supplyingId,
        priority,
        neededBy: neededBy || undefined,
        justification: justification.trim() || undefined,
        submit: submitNow,
        lines: lines.map((l) => ({ productId: l.productId, quantity: baseQty(l), notes: l.notes.trim() || undefined })),
      });
      setResult(outcome);
      if (outcome.ok && outcome.id) router.push(`${REQUISITION_ROUTES.detail(outcome.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
    });
  };

  return (
    <div className="space-y-5">
      {notice && !result && <Alert tone="info">{notice}</Alert>}
      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Pontos de stock</CardTitle>
          {interUnit && <Badge tone="info">Entre Unidades de Negócio</Badge>}
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[1fr_auto_1fr]">
          <Field label="Ponto requisitante" htmlFor="requestingStockPointId" required error={fieldErrors?.requestingStockPointId} hint="Ponto que precisa dos produtos">
            <Select id="requestingStockPointId" value={requestingId} onChange={(e) => {
                const value = e.target.value;
                setRequestingId(value);
                if (value === supplyingId) setSupplyingId('');
              }}
              required
            >
              <option value="" disabled>
                Escolha o ponto requisitante
              </option>
              {groupByUnit(requesting).map((g) => (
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
          <ArrowLeft className="hidden size-5 self-center text-muted md:mt-6 md:block" aria-hidden />
          <Field
            label="Ponto fornecedor"
            htmlFor="supplyingStockPointId"
            required
            error={fieldErrors?.supplyingStockPointId}
            hint={supplyingPoint && !supplyingPoint.stockVisible ? 'Vê apenas se cada produto está disponível neste ponto' : 'Ponto que vai atender o pedido'}
          >
            <Select id="supplyingStockPointId" value={supplyingId} onChange={(e) => setSupplyingId(e.target.value)} required>
              <option value="" disabled>
                Escolha o ponto fornecedor
              </option>
              {supplyingGroups.map((g) => (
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
          <div className="grid gap-4 sm:grid-cols-2 md:col-span-3">
            <Field label="Prioridade" htmlFor="priority">
              <Select id="priority" value={priority} onChange={(e) => setPriority(e.target.value === 'URGENT' ? 'URGENT' : 'NORMAL')}>
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgente</option>
              </Select>
            </Field>
            <Field label="Necessário até" htmlFor="neededBy" error={fieldErrors?.neededBy}>
              <Input id="neededBy" type="date" value={neededBy} min={today} onChange={(e) => setNeededBy(e.target.value)} />
            </Field>
          </div>
          <Field label="Justificação" htmlFor="justification" className="md:col-span-3" error={fieldErrors?.justification}>
            <Textarea
              id="justification"
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              maxLength={1000}
              placeholder="Motivo do pedido (ex.: rutura prevista, campanha, abertura de loja)"
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Produtos</CardTitle>
          <span className="text-sm text-muted">
            {lines.length} linha(s) · {formatQuantity(totalQty)} un.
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
              disabled={!supplyingId}
              placeholder={supplyingId ? 'Pesquisar por nome, SKU ou ler o código de barras (Enter)' : 'Escolha primeiro o ponto fornecedor'}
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
                      {r.supplying.detailed ? (
                        <span className={cn('text-xs whitespace-nowrap tabular-nums', r.supplying.available > 0 ? 'text-muted' : 'text-status-out')}>
                          Disp. {formatQuantity(r.supplying.available)} {r.unitCode}
                        </span>
                      ) : (
                        <span className={cn('text-xs whitespace-nowrap', r.supplying.inStock ? 'text-status-ok' : 'text-status-out')}>
                          {r.supplying.inStock ? 'Disponível' : 'Indisponível'}
                        </span>
                      )}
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
                  <TH className="text-right">Stock requisitante</TH>
                  <TH className="text-right">Disponível fornecedor</TH>
                  <TH>Quantidade</TH>
                  <TH>Notas</TH>
                  <TH className="w-10">
                    <span className="sr-only">Remover</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {lines.map((l) => {
                  const qty = baseQty(l);
                  const unavailable = l.supplying && !l.supplying.detailed && !l.supplying.inStock;
                  return (
                    <TR key={l.key} className="align-top">
                      <TD>
                        <p className="font-medium">{l.name}</p>
                        <p className="font-mono text-xs text-muted">{l.sku}</p>
                        {unavailable && <p className="mt-1 text-xs text-status-low">Sem stock disponível no fornecedor neste momento</p>}
                      </TD>
                      <TD className="text-right tabular-nums">
                        {l.requesting ? formatQuantity(l.requesting.quantity) : '—'}
                        {l.requesting && (l.requesting.minStock > 0 || l.requesting.maxStock !== null) && (
                          <p className="text-xs text-muted">
                            mín. {formatQuantity(l.requesting.minStock)}
                            {l.requesting.maxStock !== null && ` · máx. ${formatQuantity(l.requesting.maxStock)}`}
                          </p>
                        )}
                      </TD>
                      <TD className="text-right">
                        <SupplyingAvailabilityCell availability={l.supplying} unitCode={l.unitCode} requested={qty} />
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
                            aria-invalid={qty <= 0}
                          />
                          {l.packagings.length > 0 ? (
                            <>
                              <label htmlFor={`pack-${l.key}`} className="sr-only">
                                Embalagem
                              </label>
                              <Select id={`pack-${l.key}`} className="w-auto" value={String(l.factor)} onChange={(e) => update(l.key, { factor: Number(e.target.value) || 1 })}>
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
                        {l.factor !== 1 && qty > 0 && (
                          <p className="mt-1 text-xs text-muted">
                            = {formatQuantity(qty)} {l.unitCode}
                          </p>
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
          {invalidLines && <p className="text-xs text-status-out">Todas as linhas têm de ter uma quantidade maior que zero.</p>}
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" size="lg" onClick={() => router.back()} disabled={pending}>
          Voltar
        </Button>
        <Button variant="secondary" size="lg" onClick={() => submit(false)} disabled={pending || !requestingId || !supplyingId || lines.length === 0 || invalidLines}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          Guardar rascunho
        </Button>
        <Button size="lg" onClick={() => submit(true)} disabled={pending || !requestingId || !supplyingId || lines.length === 0 || invalidLines}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          Submeter
        </Button>
      </div>
    </div>
  );
}
