'use client';

import { Loader2, Save, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Checkbox, Input, Select } from '@/components/ui/input';
import { ROLE_LABELS } from '@/constants/navigation';
import { ProductPicker } from '@/features/transfers/components/ProductPicker';
import { cn } from '@/lib/utils';
import type { Role } from '@/types/api';
import { listInventoryCounters, saveInventory, type InventoryCommandResult } from '../actions/inventory-actions';
import { TYPE_HINT, TYPE_LABEL } from '../labels';
import { INVENTORY_ROUTES } from '../routes';
import type { CounterOption, InventoryEditorInitial, InventoryProductOption, InventoryType } from '../types';

interface InventoryEditorProps {
  mode: 'new' | 'edit';
  points: { id: string; name: string; group: string }[];
  categories: { id: string; name: string; parentId: string | null }[];
  initial: InventoryEditorInitial;
}

const TYPES: InventoryType[] = ['TOTAL', 'CATEGORY', 'LIST', 'CYCLIC'];

/** Categorias em árvore (pai seguido dos filhos, com indentação). */
function categoryRows(categories: InventoryEditorProps['categories']) {
  const byParent = new Map<string | null, InventoryEditorProps['categories']>();
  for (const c of categories) byParent.set(c.parentId, [...(byParent.get(c.parentId) ?? []), c]);
  const known = new Set(categories.map((c) => c.id));
  const rows: { id: string; name: string; depth: number }[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const c of (byParent.get(parentId) ?? []).sort((a, b) => a.name.localeCompare(b.name, 'pt'))) {
      rows.push({ id: c.id, name: c.name, depth });
      walk(c.id, depth + 1);
    }
  };
  walk(null, 0);
  // Categorias cujo pai não está na lista (inativo) aparecem na raiz.
  for (const c of categories) if (c.parentId && !known.has(c.parentId) && !rows.some((r) => r.id === c.id)) rows.push({ id: c.id, name: c.name, depth: 0 });
  return rows;
}

/** UC-S08 1–3 — Novo inventário / editar rascunho. */
export function InventoryEditor({ mode, points, categories, initial }: InventoryEditorProps) {
  const router = useRouter();
  const [stockPointId, setStockPointId] = useState(initial.stockPointId);
  const [type, setType] = useState<InventoryType>(initial.type);
  const [plannedDate, setPlannedDate] = useState(initial.plannedDate);
  const [description, setDescription] = useState(initial.description);
  const [blindCount, setBlindCount] = useState(initial.blindCount);
  const [blockMovements, setBlockMovements] = useState(initial.blockMovements);
  const [blockTouched, setBlockTouched] = useState(mode === 'edit');
  const [categoryIds, setCategoryIds] = useState<string[]>(initial.categoryIds);
  const [products, setProducts] = useState<InventoryProductOption[]>(initial.products);
  const [cyclicCount, setCyclicCount] = useState(initial.cyclicCount);
  const [counterIds, setCounterIds] = useState<string[]>(initial.counterIds);
  const [counters, setCounters] = useState<CounterOption[]>([]);
  const [loadingCounters, startCounters] = useTransition();
  const [result, setResult] = useState<InventoryCommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const catRows = useMemo(() => categoryRows(categories), [categories]);
  const groups = useMemo(() => [...new Set(points.map((p) => p.group))], [points]);
  const errors = result && !result.ok ? (result.fieldErrors ?? {}) : {};

  const loadCounters = (pointId: string) =>
    startCounters(async () => {
      const rows = pointId ? await listInventoryCounters(pointId) : [];
      setCounters(rows);
      setCounterIds((ids) => ids.filter((id) => rows.some((r) => r.id === id)));
    });

  useEffect(() => {
    if (!initial.stockPointId) return;
    void listInventoryCounters(initial.stockPointId).then(setCounters);
  }, [initial.stockPointId]);

  const changeType = (next: InventoryType) => {
    setType(next);
    // 2.5 — por omissão "Sim" apenas no inventário Total (enquanto o utilizador não escolher).
    if (!blockTouched) setBlockMovements(next === 'TOTAL');
  };

  const toggle = (list: string[], id: string, on: boolean) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));

  const submit = () =>
    startTransition(async () => {
      const outcome = await saveInventory({
        id: initial.id,
        stockPointId,
        type,
        plannedDate: plannedDate || undefined,
        description: description.trim() || undefined,
        blindCount,
        blockMovements,
        categoryIds,
        productIds: products.map((p) => p.id),
        cyclicCount: cyclicCount ? Number(cyclicCount) : undefined,
        counterIds,
      });
      setResult(outcome);
      if (outcome.ok && outcome.id) {
        router.push(`${INVENTORY_ROUTES.detail(outcome.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
      }
    });

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Ponto de stock e âmbito</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Ponto de stock" htmlFor="inv-point" required error={errors.stockPointId}>
              <Select
                id="inv-point"
                value={stockPointId}
                onChange={(e) => {
                  setStockPointId(e.target.value);
                  loadCounters(e.target.value);
                }}
                required
              >
                <option value="">Escolha o ponto…</option>
                {groups.map((g) => (
                  <optgroup key={g} label={g}>
                    {points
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
            <Field label="Data prevista" htmlFor="inv-date" error={errors.plannedDate}>
              <Input id="inv-date" type="date" value={plannedDate} onChange={(e) => setPlannedDate(e.target.value)} />
            </Field>
            <Field label="Descrição" htmlFor="inv-desc" error={errors.description}>
              <Input id="inv-desc" value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: Inventário anual" />
            </Field>
          </div>

          <fieldset>
            <legend className="text-sm font-medium">Tipo de inventário</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {TYPES.map((t) => (
                <label
                  key={t}
                  className={cn(
                    'cursor-pointer rounded-lg border p-3 transition-colors',
                    type === t ? 'border-primary bg-primary-soft' : 'border-border hover:bg-surface-muted',
                  )}
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <input type="radio" name="inv-type" value={t} checked={type === t} onChange={() => changeType(t)} className="accent-[var(--primary)]" />
                    {TYPE_LABEL[t]}
                  </span>
                  <span className="mt-1 block text-xs text-muted">{TYPE_HINT[t]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {type === 'CATEGORY' && (
            <Field label="Categorias" htmlFor="inv-categories" required error={errors.categoryIds} hint="Ao escolher uma categoria são incluídas as subcategorias.">
              <div id="inv-categories" className="grid max-h-64 gap-1 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2">
                {catRows.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-sm" style={{ paddingLeft: `${c.depth * 1.25}rem` }}>
                    <Checkbox checked={categoryIds.includes(c.id)} onChange={(e) => setCategoryIds((ids) => toggle(ids, c.id, e.target.checked))} />
                    {c.name}
                  </label>
                ))}
              </div>
            </Field>
          )}

          {type === 'LIST' && (
            <div className="space-y-3">
              <ProductPicker
                label="Adicionar produto à lista"
                onPick={(p) => setProducts((list) => (list.some((x) => x.id === p.id) ? list : [...list, { id: p.id, sku: p.sku, name: p.name, unitCode: p.unitCode, tracksExpiry: p.tracksExpiry }]))}
              />
              {errors.productIds && <p className="text-xs text-status-out">{errors.productIds[0]}</p>}
              {products.length === 0 ? (
                <p className="text-sm text-muted">Pesquise por nome, SKU ou leia o código de barras para adicionar produtos.</p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {products.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <span>
                        <span className="font-medium">{p.name}</span> <span className="font-mono text-xs text-muted">{p.sku}</span>
                        {p.tracksExpiry && <span className="ml-2 text-xs text-muted">(por lote)</span>}
                      </span>
                      <Button variant="ghost" size="icon" aria-label={`Retirar ${p.name}`} onClick={() => setProducts((list) => list.filter((x) => x.id !== p.id))}>
                        <Trash2 aria-hidden />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-muted">{products.length} produto(s) selecionado(s)</p>
            </div>
          )}

          {type === 'CYCLIC' && (
            <Field
              label="Número de produtos a contar"
              htmlFor="inv-cyclic"
              required
              error={errors.cyclicCount}
              hint="Escolhe os produtos há mais tempo sem contagem e, de seguida, os com movimento mais recente. Produtos noutro inventário aberto são ignorados."
              className="max-w-sm"
            >
              <Input id="inv-cyclic" type="number" min={1} max={2000} step={1} value={cyclicCount} onChange={(e) => setCyclicCount(e.target.value)} />
            </Field>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Opções da contagem</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-start gap-3 text-sm">
              <Checkbox className="mt-0.5" checked={blindCount} onChange={(e) => setBlindCount(e.target.checked)} />
              <span>
                <span className="font-medium">Contagem às cegas</span>
                <span className="block text-xs text-muted">O contador não vê a quantidade do sistema durante a contagem.</span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm">
              <Checkbox
                className="mt-0.5"
                checked={blockMovements}
                onChange={(e) => {
                  setBlockTouched(true);
                  setBlockMovements(e.target.checked);
                }}
              />
              <span>
                <span className="font-medium">Bloquear movimentos durante a contagem</span>
                <span className="block text-xs text-muted">Recusa expedições, receções e ajustes dos produtos incluídos até à regularização ou cancelamento.</span>
              </span>
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contadores atribuídos</CardTitle>
            {loadingCounters && <Loader2 className="size-4 animate-spin text-muted" aria-label="A carregar" />}
          </CardHeader>
          <CardContent>
            {!stockPointId ? (
              <p className="text-sm text-muted">Escolha o ponto de stock para ver os utilizadores com acesso.</p>
            ) : counters.length === 0 ? (
              <p className="text-sm text-muted">{loadingCounters ? 'A carregar…' : 'Sem utilizadores elegíveis.'}</p>
            ) : (
              <div className="space-y-2">
                {counters.map((u) => (
                  <label key={u.id} className="flex items-center gap-3 text-sm">
                    <Checkbox checked={counterIds.includes(u.id)} onChange={(e) => setCounterIds((ids) => toggle(ids, u.id, e.target.checked))} />
                    <span>
                      {u.name} <span className="text-xs text-muted">· {ROLE_LABELS[u.role as Role] ?? u.role}</span>
                    </span>
                  </label>
                ))}
                <p className="pt-1 text-xs text-muted">Sem contadores atribuídos, qualquer operador com acesso ao ponto pode contar.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={() => router.back()}>
          Voltar
        </Button>
        <Button type="submit" disabled={pending || !stockPointId}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
          {mode === 'new' ? 'Criar inventário' : 'Guardar e regenerar linhas'}
        </Button>
      </div>
    </form>
  );
}
