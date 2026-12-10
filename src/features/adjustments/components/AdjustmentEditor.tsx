'use client';

import { Loader2, ScanBarcode, Search, Send, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatDate, formatMoney, formatQuantity } from '@/lib/utils';
import { saveAdjustment, searchAdjustmentProducts, type CommandResult } from '../actions/adjustment-actions';
import { type EditorInitial, type EditorLine, lineFromCandidate, lineIssues, parseQty, suggestedLot } from '../editor-lines';
import { DIRECTION_LABEL, REASON_LABEL, REASONS } from '../labels';
import { ADJUSTMENT_ROUTES } from '../routes';
import type { AdjustmentCandidate, AdjustmentDirection, AdjustmentPoint, AdjustmentReason } from '../types';
import { groupPointsByUnit } from './point-groups';

interface AdjustmentEditorProps {
  points: AdjustmentPoint[];
  initial: EditorInitial;
  currency: string;
  notice?: string;
}

/** UC-S09 1–5 — Criar / editar ajuste. */
export function AdjustmentEditor({ points, initial, currency, notice }: AdjustmentEditorProps) {
  const router = useRouter();
  const [pointId, setPointId] = useState(initial.stockPointId);
  const [direction, setDirection] = useState<AdjustmentDirection>(initial.direction);
  const [reason, setReason] = useState<AdjustmentReason | ''>(initial.reason);
  const [reasonDescription, setReasonDescription] = useState(initial.reasonDescription);
  const [notes, setNotes] = useState(initial.notes);
  const [lines, setLines] = useState<EditorLine[]>(initial.lines);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<AdjustmentCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);
  const firstRender = useRef(true);

  const point = points.find((p) => p.id === pointId);
  const shortfalls = result && !result.ok ? (result.shortfalls ?? []) : [];
  const fieldErrors = result && !result.ok ? result.fieldErrors : undefined;

  // Ao mudar o ponto, atualiza o disponível e os lotes das linhas já escolhidas.
  const productIdsKey = [...new Set(lines.map((l) => l.productId))].join(',');
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!pointId || !productIdsKey) return;
    let cancelled = false;
    void searchAdjustmentProducts({ stockPointId: pointId, productIds: productIdsKey.split(',') }).then((rows) => {
      if (cancelled) return;
      const byId = new Map(rows.map((r) => [r.id, r]));
      setLines((current) =>
        current.map((l) => {
          const c = byId.get(l.productId);
          return c ? { ...l, available: c.available, reserved: c.stock.reserved, lots: c.lots } : { ...l, available: 0, reserved: 0, lots: [] };
        }),
      );
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando muda o ponto
  }, [pointId]);

  // Pesquisa com atraso (nome, SKU ou código de barras).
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
      void searchAdjustmentProducts({ stockPointId: pointId, search: term }).then((rows) => {
        if (ticket !== request.current) return;
        setResults(rows.slice(0, 8));
        setSearching(false);
      });
    }, 250);
  };

  const addCandidate = (c: AdjustmentCandidate) => {
    setLines((current) => {
      const existing = !c.tracksExpiry ? current.find((l) => l.productId === c.id) : undefined;
      if (existing) {
        // leitura repetida do mesmo código soma uma unidade
        return current.map((l) => (l === existing ? { ...l, qty: String(parseQty(l.qty) + 1) } : l));
      }
      const used = new Set(current.filter((l) => l.productId === c.id).map((l) => l.lotNumber));
      const lot = direction === 'OUT' ? suggestedLot(c.lots.filter((l) => !used.has(l.lotNumber)), reason) : undefined;
      return [...current, lineFromCandidate(c, { qty: '1', lotNumber: lot?.lotNumber })];
    });
    onSearch('');
    searchRef.current?.focus();
  };

  const onSearchKey = async (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const term = search.trim();
    if (!term || !pointId) return;
    const rows = results.length ? results : await searchAdjustmentProducts({ stockPointId: pointId, search: term });
    const exact = rows.find((r) => r.barcodes.includes(term) || r.sku.toLowerCase() === term.toLowerCase());
    const pick = exact ?? (rows.length === 1 ? rows[0] : undefined);
    if (pick) addCandidate(pick);
  };

  const update = (key: string, changes: Partial<EditorLine>) => setLines((current) => current.map((l) => (l.key === key ? { ...l, ...changes } : l)));

  const issues = new Map(lines.map((l) => [l.key, lineIssues(l, lines, direction)]));
  const blocking = [...issues.values()].some((list) => list.some((i) => i.kind === 'blocking'));
  const overStock = [...issues.values()].some((list) => list.some((i) => i.kind === 'stock'));
  const missingHeader = !pointId || !reason || (reason === 'OTHER' && !reasonDescription.trim()) || lines.length === 0;
  const total = lines.reduce((s, l) => s + parseQty(l.qty) * l.costPrice, 0);
  const totalRounded = Math.round(total * 100) / 100;
  const limit = point?.autoApproveLimit ?? 0;

  const submit = (submitNow: boolean) => {
    if (!reason) return;
    setResult(null);
    startTransition(async () => {
      const outcome = await saveAdjustment({
        id: initial.id,
        stockPointId: pointId,
        direction,
        reason,
        reasonDescription: reasonDescription.trim() || undefined,
        notes: notes.trim() || undefined,
        submit: submitNow,
        lines: lines.map((l) => {
          const existing = l.lots.find((x) => x.lotNumber === l.lotNumber.trim());
          return {
            productId: l.productId,
            quantity: parseQty(l.qty),
            lotNumber: l.tracksExpiry ? l.lotNumber.trim() || undefined : undefined,
            expiryDate: l.tracksExpiry && direction === 'IN' ? (existing?.expiryDate.slice(0, 10) ?? (l.expiryDate || undefined)) : undefined,
            notes: l.notes.trim() || undefined,
          };
        }),
      });
      setResult(outcome);
      if (outcome.ok && outcome.id) {
        router.push(`${ADJUSTMENT_ROUTES.detail(outcome.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
      }
    });
  };

  return (
    <div className="space-y-5">
      {notice && !result && <Alert tone="info">{notice}</Alert>}
      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Dados do ajuste</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Ponto de stock" htmlFor="stockPointId" required error={fieldErrors?.stockPointId}>
            <Select id="stockPointId" value={pointId} onChange={(e) => setPointId(e.target.value)} required>
              <option value="" disabled>
                Escolha o ponto de stock
              </option>
              {groupPointsByUnit(points).map((g) => (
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
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-foreground">
              Tipo<span className="ml-0.5 text-status-out">*</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {(['OUT', 'IN'] as const).map((d) => (
                <label
                  key={d}
                  className={cn(
                    'flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm transition-colors',
                    direction === d ? 'border-primary bg-primary-soft text-link' : 'border-border bg-surface hover:bg-surface-muted',
                  )}
                >
                  <input type="radio" name="direction" value={d} checked={direction === d} onChange={() => setDirection(d)} className="accent-[var(--primary)]" />
                  {DIRECTION_LABEL[d]}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Motivo" htmlFor="reason" required error={fieldErrors?.reason}>
            <Select id="reason" value={reason} onChange={(e) => setReason(e.target.value as AdjustmentReason | '')} required>
              <option value="" disabled>
                Escolha o motivo
              </option>
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {REASON_LABEL[r]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Descrição do motivo"
            htmlFor="reasonDescription"
            required={reason === 'OTHER'}
            error={fieldErrors?.reasonDescription}
            hint={reason === 'OTHER' ? 'Obrigatória quando o motivo é "Outro"' : 'Opcional'}
          >
            <Input id="reasonDescription" value={reasonDescription} onChange={(e) => setReasonDescription(e.target.value)} maxLength={250} />
          </Field>
          <Field label="Observações" htmlFor="notes" className="md:col-span-2">
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} placeholder="Circunstâncias da ocorrência, nº do auto, responsável…" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Produtos</CardTitle>
          <span className="text-sm text-muted">
            {lines.length} linha(s) · {formatMoney(totalRounded, currency, 2)}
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
              disabled={!pointId}
              placeholder={pointId ? 'Pesquisar por nome, SKU ou ler o código de barras (Enter)' : 'Escolha primeiro o ponto de stock'}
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
                  <TH>Lote</TH>
                  <TH>Quantidade</TH>
                  <TH className="text-right">Custo unit.</TH>
                  <TH className="text-right">Valor</TH>
                  <TH>Notas</TH>
                  <TH className="w-10">
                    <span className="sr-only">Remover</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {lines.map((l) => {
                  const lineProblems = issues.get(l.key) ?? [];
                  const shortfall = shortfalls.find((s) => s.productId === l.productId && (!s.lotNumber || s.lotNumber === l.lotNumber.trim()));
                  const existingLot = l.lots.find((x) => x.lotNumber === l.lotNumber.trim());
                  const qty = parseQty(l.qty);
                  return (
                    <TR key={l.key} className="align-top">
                      <TD>
                        <p className="font-medium">{l.name}</p>
                        <p className="font-mono text-xs text-muted">{l.sku}</p>
                        {lineProblems.map((i) => (
                          <p key={i.text} className={cn('mt-1 text-xs', i.kind === 'stock' ? 'text-status-out' : 'text-status-low')}>
                            {i.text}
                          </p>
                        ))}
                        {shortfall && (
                          <p className="mt-1 text-xs font-medium text-status-out">
                            Sem stock suficiente{shortfall.lotNumber ? ` no lote ${shortfall.lotNumber}` : ''}: pedido {formatQuantity(shortfall.requested)}, disponível{' '}
                            {formatQuantity(shortfall.available)}
                          </p>
                        )}
                      </TD>
                      <TD className="text-right tabular-nums">
                        {l.available === null ? '—' : formatQuantity(l.available)}
                        {l.reserved > 0 && <p className="text-xs text-muted">{formatQuantity(l.reserved)} reservado</p>}
                      </TD>
                      <TD>
                        {!l.tracksExpiry ? (
                          <span className="text-muted">—</span>
                        ) : direction === 'OUT' ? (
                          l.lots.length === 0 ? (
                            <span className="text-xs text-status-out">Sem lotes com stock</span>
                          ) : (
                            <>
                              <label htmlFor={`lot-${l.key}`} className="sr-only">
                                Lote de {l.name}
                              </label>
                              <Select id={`lot-${l.key}`} className="w-60" value={l.lotNumber} onChange={(e) => update(l.key, { lotNumber: e.target.value })}>
                                <option value="" disabled>
                                  Escolha o lote
                                </option>
                                {l.lots.map((lot) => (
                                  <option key={lot.id} value={lot.lotNumber}>
                                    {lot.lotNumber} · val. {formatDate(lot.expiryDate)} · {formatQuantity(lot.quantity)} {l.unitCode}
                                    {lot.expired ? ' · EXPIRADO' : ''}
                                  </option>
                                ))}
                              </Select>
                              {existingLot?.expired && (
                                <Badge tone="out" className="mt-1">
                                  Lote expirado
                                </Badge>
                              )}
                            </>
                          )
                        ) : (
                          <div className="flex flex-col gap-1.5">
                            <label htmlFor={`lot-${l.key}`} className="sr-only">
                              Lote de {l.name}
                            </label>
                            <Input
                              id={`lot-${l.key}`}
                              list={`lots-${l.key}`}
                              value={l.lotNumber}
                              onChange={(e) => update(l.key, { lotNumber: e.target.value })}
                              placeholder="Lote (novo ou existente)"
                              className="w-48"
                              maxLength={60}
                            />
                            <datalist id={`lots-${l.key}`}>
                              {l.lots.map((lot) => (
                                <option key={lot.id} value={lot.lotNumber}>
                                  val. {formatDate(lot.expiryDate)}
                                </option>
                              ))}
                            </datalist>
                            <label htmlFor={`exp-${l.key}`} className="sr-only">
                              Validade do lote de {l.name}
                            </label>
                            {existingLot ? (
                              <span className="text-xs text-muted">
                                Lote existente · val. {formatDate(existingLot.expiryDate)}
                                {existingLot.expired && ' · expirado'}
                              </span>
                            ) : (
                              <Input id={`exp-${l.key}`} type="date" value={l.expiryDate} onChange={(e) => update(l.key, { expiryDate: e.target.value })} className="w-48" />
                            )}
                          </div>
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
                            aria-invalid={lineProblems.some((i) => i.kind === 'stock') || !!shortfall}
                          />
                          <span className="text-xs text-muted">{l.unitCode}</span>
                        </div>
                      </TD>
                      <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(l.costPrice, currency, 2)}</TD>
                      <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(Math.round(qty * l.costPrice * 100) / 100, currency, 2)}</TD>
                      <TD>
                        <label htmlFor={`notes-${l.key}`} className="sr-only">
                          Notas de {l.name}
                        </label>
                        <Input id={`notes-${l.key}`} value={l.notes} onChange={(e) => update(l.key, { notes: e.target.value })} maxLength={250} className="min-w-36" />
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
          {point && lines.length > 0 && (
            <p className="text-sm text-muted">
              {limit <= 0
                ? `Os ajustes de ${point.businessUnitName} requerem sempre aprovação do Administrador da UN.`
                : totalRounded < limit
                  ? `Valor abaixo do limite de auto-aprovação da UN (${formatMoney(limit, currency, 2)}): ao submeter, o ajuste é aplicado de imediato.`
                  : `Valor igual ou acima do limite de auto-aprovação da UN (${formatMoney(limit, currency, 2)}): ao submeter, o ajuste fica a aguardar aprovação.`}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {overStock && <span className="text-sm text-status-out">Corrija as saídas acima do disponível para submeter.</span>}
        <Button variant="ghost" size="lg" onClick={() => router.back()} disabled={pending}>
          Voltar
        </Button>
        <Button variant="secondary" size="lg" onClick={() => submit(false)} disabled={pending || missingHeader || blocking}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          Guardar rascunho
        </Button>
        <Button size="lg" onClick={() => submit(true)} disabled={pending || missingHeader || blocking || overStock}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          Submeter
        </Button>
      </div>
    </div>
  );
}
