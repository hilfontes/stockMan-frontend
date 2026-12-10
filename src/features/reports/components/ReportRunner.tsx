'use client';

import { CalendarClock, Download, Loader2, Play, Save, Star, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox, Input, Select } from '@/components/ui/input';
import { ProductPicker } from '@/features/transfers/components/ProductPicker';
import { cn } from '@/lib/utils';
import { deleteReportView, runReport, setReportFavorite } from '../actions/report-actions';
import type { ReportDetail, ReportFilters, ReportRecipient, ReportRunResponse, ReportView } from '../types';
import { MultiSelect, type MultiOption } from './MultiSelect';
import { ReportResultView } from './ReportResultView';
import { SaveViewDialog } from './SaveViewDialog';
import { ScheduleDialog } from './ScheduleDialog';

export interface RunnerUnit {
  id: string;
  code: string;
  name: string;
  stockPoints: Array<{ id: string; name: string }>;
}

interface ReportRunnerProps {
  report: ReportDetail;
  units: RunnerUnit[];
  /** Super Admin / Consulta com "Ver todas as UN" */
  canSeeAllUnits: boolean;
  categories: Array<{ id: string; name: string; parentId: string | null }>;
  suppliers: Array<{ id: string; name: string }>;
  initialFilters: ReportFilters;
  initialProducts: Array<{ id: string; label: string }>;
  views: ReportView[];
  activeViewId?: string;
  recipients: ReportRecipient[];
  currency: string;
  autoRun: boolean;
}

function addDays(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Filtros por omissão da especificação (período, agrupamento, parâmetros). */
export function defaultFilters(report: ReportDetail, base: ReportFilters): ReportFilters {
  const spec = report.filters;
  const f: ReportFilters = { ...base };
  if (spec.period && !f.from && !f.to) {
    const days = f.periodDays ?? spec.defaultPeriodDays ?? (spec.period === 'required' ? 30 : undefined);
    if (days) {
      f.to = report.today;
      f.from = addDays(report.today, -(days - 1));
    }
  }
  delete f.periodDays;
  if (spec.date && !f.date) f.date = report.today;
  if (spec.groupBy && !f.groupBy) f.groupBy = spec.groupBy.default;
  if (spec.params?.length) f.params = Object.fromEntries(spec.params.map((p) => [p.key, f.params?.[p.key] ?? p.default]));
  return f;
}

/** Filtros a enviar: só os aplicáveis ao relatório, sem valores vazios. */
function cleanFilters(report: ReportDetail, f: ReportFilters): ReportFilters {
  const spec = report.filters;
  const out: ReportFilters = {};
  if (f.businessUnitIds?.length) out.businessUnitIds = f.businessUnitIds;
  if (f.stockPointIds?.length) out.stockPointIds = f.stockPointIds;
  if (spec.period) {
    if (f.from) out.from = f.from;
    if (f.to) out.to = f.to;
  }
  if (spec.date && f.date) out.date = f.date;
  if (spec.categories && f.categoryIds?.length) out.categoryIds = f.categoryIds;
  if ((spec.products || spec.singleProduct) && f.productIds?.length) out.productIds = spec.singleProduct ? f.productIds.slice(0, 1) : f.productIds;
  if (spec.suppliers && f.supplierIds?.length) out.supplierIds = f.supplierIds;
  if (spec.groupBy && f.groupBy) out.groupBy = f.groupBy;
  if (spec.params?.length && f.params) out.params = f.params;
  return out;
}

/** UC-S12 3–5 — Filtros comuns, "Gerar", resultado, exportação, vistas e agendamento. */
export function ReportRunner(props: ReportRunnerProps) {
  const { report, units, canSeeAllUnits, categories, suppliers, recipients, currency } = props;
  const spec = report.filters;
  const [filters, setFilters] = useState<ReportFilters>(() => defaultFilters(report, props.initialFilters));
  const [products, setProducts] = useState(props.initialProducts);
  const [response, setResponse] = useState<ReportRunResponse | null>(null);
  const [generated, setGenerated] = useState<ReportFilters | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [favorite, setFavorite] = useState(report.favorite);
  const [viewId, setViewId] = useState(props.activeViewId ?? '');
  const [dialog, setDialog] = useState<'view' | 'schedule' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const autoRan = useRef(false);

  const set = (changes: Partial<ReportFilters>) => setFilters((f) => ({ ...f, ...changes }));
  const setParam = (key: string, value: number | boolean | string) => setFilters((f) => ({ ...f, params: { ...f.params, [key]: value } }));

  const selectedUnits = filters.businessUnitIds ?? [];
  const pointUnits = selectedUnits.length ? units.filter((u) => selectedUnits.includes(u.id)) : units;
  const pointOptions: MultiOption[] = pointUnits.flatMap((u) => u.stockPoints.map((p) => ({ id: p.id, label: p.name, group: units.length > 1 ? `${u.name} (${u.code})` : undefined })));
  const categoryOptions: MultiOption[] = categories
    .filter((c) => !c.parentId)
    .flatMap((c) => [{ id: c.id, label: c.name }, ...categories.filter((s) => s.parentId === c.id).map((s) => ({ id: s.id, label: s.name, indent: true }))]);

  const run = (f: ReportFilters = filters) => {
    const payload = cleanFilters(report, { ...f, productIds: products.map((p) => p.id) });
    if (spec.singleProduct && !payload.productIds?.length) {
      setError('Escolha um produto.');
      return;
    }
    if (spec.singleStockPoint && payload.stockPointIds?.length !== 1) {
      setError('Escolha um ponto de stock.');
      return;
    }
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await runReport(report.key, payload);
      if (result.ok && result.data) {
        setResponse(result.data);
        setGenerated(payload);
      } else if (!result.ok) {
        setError(result.error);
      }
    });
  };

  useEffect(() => {
    if (props.autoRun && !autoRan.current) {
      autoRan.current = true;
      run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- execução inicial única (vista aberta por link)
  }, []);

  const loadView = (id: string) => {
    setViewId(id);
    const view = props.views.find((v) => v.id === id);
    if (!view) return;
    setFilters(defaultFilters(report, view.filters));
    setProducts((view.filters.productIds ?? []).map((pid) => products.find((p) => p.id === pid) ?? { id: pid, label: 'Produto da vista' }));
    setResponse(null);
  };

  const toggleFavorite = () => {
    const next = !favorite;
    setFavorite(next);
    startTransition(async () => {
      const result = await setReportFavorite(report.key, next);
      if (!result.ok) setFavorite(!next);
    });
  };

  const removeView = (id: string) => {
    if (!window.confirm('Eliminar esta vista?')) return;
    startTransition(async () => {
      const result = await deleteReportView(id);
      if (result.ok) {
        setViewId('');
        setMessage('Vista eliminada');
      } else setError(result.error);
    });
  };

  const exportHref = (format: string) =>
    `/api/reports/${report.key}/export?format=${format}&filters=${encodeURIComponent(JSON.stringify(generated ?? cleanFilters(report, { ...filters, productIds: products.map((p) => p.id) })))}`;
  const currentView = props.views.find((v) => v.id === viewId);
  const allUnitsLabel = canSeeAllUnits ? 'Todas as UN' : (units[0]?.name ?? 'A minha UN');

  return (
    <div className="space-y-5">
      <Card className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {props.views.length > 0 && (
              <>
                <label htmlFor="rp-view" className="text-sm text-muted">
                  Vista
                </label>
                <Select id="rp-view" className="w-auto max-w-64" value={viewId} onChange={(e) => loadView(e.target.value)}>
                  <option value="">— Filtros atuais —</option>
                  {props.views.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                      {v.own ? '' : ` (${v.ownerName})`}
                      {v.shared ? ' · partilhada' : ''}
                    </option>
                  ))}
                </Select>
                {currentView?.own && (
                  <Button variant="ghost" size="icon" onClick={() => removeView(currentView.id)} aria-label="Eliminar vista">
                    <Trash2 aria-hidden />
                  </Button>
                )}
              </>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={toggleFavorite} aria-pressed={favorite} title={favorite ? 'Remover dos favoritos' : 'Marcar como favorito'}>
            <Star className={cn(favorite && 'fill-amber-400 text-amber-500')} aria-hidden /> {favorite ? 'Favorito' : 'Marcar favorito'}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {canSeeAllUnits && units.length > 1 ? (
            <MultiSelect
              label="Unidade de Negócio"
              allLabel={allUnitsLabel}
              options={units.map((u) => ({ id: u.id, label: `${u.name} (${u.code})` }))}
              value={selectedUnits}
              onChange={(ids) => set({ businessUnitIds: ids, stockPointIds: (filters.stockPointIds ?? []).filter((p) => units.some((u) => (!ids.length || ids.includes(u.id)) && u.stockPoints.some((s) => s.id === p))) })}
            />
          ) : (
            <div>
              <span className="mb-1 block text-xs font-medium text-muted">Unidade de Negócio</span>
              <p className="flex h-9 items-center truncate rounded-lg border border-border bg-surface-muted/50 px-3 text-sm">{allUnitsLabel}</p>
            </div>
          )}

          {spec.singleStockPoint ? (
            <div>
              <label htmlFor="rp-point" className="mb-1 block text-xs font-medium text-muted">
                Ponto de stock *
              </label>
              <Select id="rp-point" value={filters.stockPointIds?.[0] ?? ''} onChange={(e) => set({ stockPointIds: e.target.value ? [e.target.value] : [] })}>
                <option value="">Escolha o ponto…</option>
                {pointUnits.map((u) => (
                  <optgroup key={u.id} label={`${u.name} (${u.code})`}>
                    {u.stockPoints.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </div>
          ) : (
            <MultiSelect label="Pontos de stock" allLabel="Todos os pontos" options={pointOptions} value={filters.stockPointIds ?? []} onChange={(ids) => set({ stockPointIds: ids })} />
          )}

          {spec.period && (
            <div className="sm:col-span-2 lg:col-span-1">
              <span className="mb-1 block text-xs font-medium text-muted">Período{spec.period === 'required' ? ' *' : ''}</span>
              <div className="flex items-center gap-1">
                <label htmlFor="rp-from" className="sr-only">
                  Data inicial
                </label>
                <Input id="rp-from" type="date" value={filters.from ?? ''} max={filters.to ?? report.today} onChange={(e) => set({ from: e.target.value || undefined })} />
                <span className="text-muted" aria-hidden>
                  –
                </span>
                <label htmlFor="rp-to" className="sr-only">
                  Data final
                </label>
                <Input id="rp-to" type="date" value={filters.to ?? ''} min={filters.from} max={report.today} onChange={(e) => set({ to: e.target.value || undefined })} />
              </div>
            </div>
          )}

          {spec.date && (
            <div>
              <label htmlFor="rp-date" className="mb-1 block text-xs font-medium text-muted">
                Data{spec.date === 'required' ? ' *' : ''}
              </label>
              <Input id="rp-date" type="date" value={filters.date ?? ''} max={report.today} onChange={(e) => set({ date: e.target.value || undefined })} />
            </div>
          )}

          {spec.categories && <MultiSelect label="Categorias" allLabel="Todas as categorias" options={categoryOptions} value={filters.categoryIds ?? []} onChange={(ids) => set({ categoryIds: ids })} />}

          {spec.suppliers && (
            <MultiSelect label="Fornecedores" allLabel="Todos os fornecedores" options={suppliers.map((s) => ({ id: s.id, label: s.name }))} value={filters.supplierIds ?? []} onChange={(ids) => set({ supplierIds: ids })} />
          )}

          {spec.groupBy && (
            <div>
              <label htmlFor="rp-group" className="mb-1 block text-xs font-medium text-muted">
                Agrupamento
              </label>
              <Select id="rp-group" value={filters.groupBy ?? spec.groupBy.default} onChange={(e) => set({ groupBy: e.target.value })}>
                {spec.groupBy.options.map((g) => (
                  <option key={g} value={g}>
                    {report.groupByLabels[g] ?? g}
                  </option>
                ))}
              </Select>
            </div>
          )}

          {spec.params?.map((p) => {
            const value = filters.params?.[p.key] ?? p.default;
            const id = `rp-param-${p.key}`;
            if (p.type === 'boolean') {
              return (
                <label key={p.key} className="flex items-end gap-2 pb-2 text-sm" title={p.help}>
                  <Checkbox checked={value === true} onChange={(e) => setParam(p.key, e.target.checked)} />
                  {p.label}
                </label>
              );
            }
            return (
              <div key={p.key}>
                <label htmlFor={id} className="mb-1 block text-xs font-medium text-muted" title={p.help}>
                  {p.label}
                </label>
                {p.type === 'select' ? (
                  <Select id={id} value={String(value)} onChange={(e) => setParam(p.key, e.target.value)}>
                    {p.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    id={id}
                    type="number"
                    inputMode={p.type === 'integer' ? 'numeric' : 'decimal'}
                    step={p.type === 'integer' ? 1 : 'any'}
                    min={p.min}
                    max={p.max}
                    value={String(value)}
                    onChange={(e) => setParam(p.key, e.target.value === '' ? p.default : Number(e.target.value))}
                  />
                )}
              </div>
            );
          })}
        </div>

        {(spec.products || spec.singleProduct) && (
          <div className="space-y-2">
            <span className="block text-xs font-medium text-muted">{spec.singleProduct ? 'Produto *' : 'Produtos'}</span>
            {(!spec.singleProduct || products.length === 0) && (
              <ProductPicker
                label={spec.singleProduct ? 'Escolher produto' : 'Adicionar produto ao filtro'}
                placeholder="Pesquisar produto por nome, SKU ou código de barras"
                onPick={(p) => setProducts((list) => (list.some((x) => x.id === p.id) ? list : [...(spec.singleProduct ? [] : list), { id: p.id, label: `${p.name} (${p.sku})` }]))}
              />
            )}
            {products.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {products.map((p) => (
                  <span key={p.id} className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-soft py-0.5 pr-1 pl-3 text-xs text-link">
                    <span className="max-w-64 truncate font-medium">{p.label}</span>
                    <button
                      type="button"
                      onClick={() => setProducts((list) => list.filter((x) => x.id !== p.id))}
                      className="rounded-full p-0.5 hover:bg-surface-muted"
                      aria-label={`Remover ${p.label}`}
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Button onClick={() => run()} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />} Gerar
          </Button>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {(['PDF', 'XLSX', 'CSV'] as const).map((f) => (
              <a
                key={f}
                href={response ? exportHref(f) : undefined}
                aria-disabled={!response}
                className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), !response && 'pointer-events-none opacity-50')}
                title={response ? `Exportar ${f === 'XLSX' ? 'Excel' : f} com os filtros gerados` : 'Gere o relatório para exportar'}
              >
                <Download aria-hidden /> {f === 'XLSX' ? 'Excel' : f}
              </a>
            ))}
            <Button variant="secondary" size="sm" onClick={() => setDialog('view')}>
              <Save aria-hidden /> Guardar vista
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setDialog('schedule')}>
              <CalendarClock aria-hidden /> Agendar
            </Button>
          </div>
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        {message && <Alert tone="success">{message}</Alert>}
      </Card>

      {response ? (
        <div className={cn('space-y-3', pending && 'opacity-60')} aria-busy={pending}>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {response.meta.lines
              .filter((l) => !['Organização', 'Gerado por'].includes(l.label))
              .map((l) => (
                <span key={l.label}>
                  <span className="font-medium text-foreground">{l.label}:</span> {l.value}
                </span>
              ))}
            <span>
              <span className="font-medium text-foreground">Linhas:</span> {response.rowCount.toLocaleString('pt-PT')}
            </span>
          </div>
          {response.truncated && <Alert>{response.result.notes?.[0] ?? `Resultado limitado a ${response.rowLimit} linhas.`}</Alert>}
          <ReportResultView result={{ ...response.result, notes: response.truncated ? response.result.notes?.slice(1) : response.result.notes }} currency={currency} />
        </div>
      ) : (
        !pending && (
          <Card className="px-6 py-12 text-center text-sm text-muted">
            Defina os filtros e clique em <span className="font-medium text-foreground">Gerar</span> para ver o relatório.
          </Card>
        )
      )}

      <SaveViewDialog
        key={currentView?.id ?? "new"}
        open={dialog === 'view'}
        onClose={() => setDialog(null)}
        reportKey={report.key}
        filters={cleanFilters(report, { ...filters, productIds: products.map((p) => p.id) })}
        current={currentView?.own ? currentView : undefined}
        onSaved={(msg) => {
          setDialog(null);
          setMessage(msg);
        }}
      />
      <ScheduleDialog
        open={dialog === 'schedule'}
        onClose={() => setDialog(null)}
        report={report}
        filters={cleanFilters(report, { ...filters, productIds: products.map((p) => p.id) })}
        recipients={recipients}
        onSaved={(msg) => {
          setDialog(null);
          setMessage(msg);
        }}
      />
    </div>
  );
}
