'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { formatCompact, formatValue } from '../format';
import type { ReportChart as ChartSpec, ReportColumn, ReportRow } from '../types';

/**
 * Gráfico do relatório (UC-S12 4; RNF 2 — legível nos temas diurno e noturno).
 * Paleta categórica validada (ordem fixa, passos próprios para o tema noturno); a tabela
 * abaixo é sempre a vista de dados completa. As linhas com o mesmo x são somadas.
 */
const SERIES_BG = [
  'bg-[#257de0] dark:bg-[#338ced]',
  'bg-[#f47230] dark:bg-[#e76624]',
  'bg-[#00b894] dark:bg-[#00a888]',
  'bg-[#f2a600] dark:bg-[#d28e05]',
  'bg-[#ee7fac] dark:bg-[#e24d8b]',
  'bg-[#008a17] dark:bg-[#0aac23]',
  'bg-[#6a4ce2] dark:bg-[#9887ef]',
  'bg-[#ec4647] dark:bg-[#eb6263]',
];
const SERIES_STROKE = [
  'stroke-[#257de0] dark:stroke-[#338ced]',
  'stroke-[#f47230] dark:stroke-[#e76624]',
  'stroke-[#00b894] dark:stroke-[#00a888]',
  'stroke-[#f2a600] dark:stroke-[#d28e05]',
  'stroke-[#ee7fac] dark:stroke-[#e24d8b]',
  'stroke-[#008a17] dark:stroke-[#0aac23]',
  'stroke-[#6a4ce2] dark:stroke-[#9887ef]',
  'stroke-[#ec4647] dark:stroke-[#eb6263]',
];
const SERIES_FILL = [
  'fill-[#257de0] dark:fill-[#338ced]',
  'fill-[#f47230] dark:fill-[#e76624]',
  'fill-[#00b894] dark:fill-[#00a888]',
  'fill-[#f2a600] dark:fill-[#d28e05]',
  'fill-[#ee7fac] dark:fill-[#e24d8b]',
  'fill-[#008a17] dark:fill-[#0aac23]',
  'fill-[#6a4ce2] dark:fill-[#9887ef]',
  'fill-[#ec4647] dark:fill-[#eb6263]',
];
const OTHER_BG = 'bg-slate-400 dark:bg-slate-500';
const OTHER_FILL = 'fill-slate-400 dark:fill-slate-500';
const MAX_PIE_SLICES = 6;
const pick = (classes: string[], i: number): string => classes[i % classes.length] ?? '';
const at = (values: number[], i: number): number => values[i] ?? 0;
const MAX_LINE_POINTS = 400;

interface Point {
  label: string;
  values: number[];
}

interface ReportChartProps {
  chart: ChartSpec;
  rows: ReportRow[];
  columns: ReportColumn[];
  currency?: string;
}

function toNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Agrega as linhas por x (soma das séries), pela ordem de aparecimento. */
export function aggregateChart(chart: ChartSpec, rows: ReportRow[], xColumn?: ReportColumn): Point[] {
  const map = new Map<string, Point>();
  for (const row of rows) {
    const raw = row[chart.x];
    const key = raw === null || raw === undefined || raw === '' ? '—' : String(raw);
    let point = map.get(key);
    if (!point) {
      const label = xColumn?.type === 'date' || xColumn?.type === 'datetime' ? formatValue(raw, xColumn.type) : key;
      point = { label, values: chart.series.map(() => 0) };
      map.set(key, point);
    }
    chart.series.forEach((s, i) => (point.values[i] = at(point.values, i) + toNumber(row[s.key])));
  }
  return [...map.values()];
}

function Tooltip({ tip }: { tip: { x: number; y: number; content: ReactNode } | null }) {
  if (!tip) return null;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 max-w-64 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground shadow-lg"
      style={{ left: tip.x, top: tip.y - 8 }}
    >
      {tip.content}
    </div>
  );
}

function Legend({ items }: { items: Array<{ label: string; className: string }> }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legenda">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span className={cn('inline-block size-2.5 rounded-sm', item.className)} aria-hidden />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

function useTooltip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ x: number; y: number; content: ReactNode } | null>(null);
  const show = (event: MouseEvent, content: ReactNode) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setTip({ x: event.clientX - box.left, y: event.clientY - box.top, content });
  };
  return { ref, tip, show, hide: () => setTip(null) };
}

export function ReportChart({ chart, rows, columns, currency }: ReportChartProps) {
  const xColumn = columns.find((c) => c.key === chart.x);
  const seriesColumns = chart.series.map((s) => columns.find((c) => c.key === s.key));
  const valueType = seriesColumns[0]?.type ?? 'number';
  const decimals = seriesColumns[0]?.decimals;
  const points = useMemo(() => aggregateChart(chart, rows, xColumn), [chart, rows, xColumn]);
  if (!points.length || points.every((p) => p.values.every((v) => v === 0))) return null;
  const format = (v: number) => formatValue(v, valueType, valueType === 'money' ? 0 : decimals);
  const unit = valueType === 'money' && currency ? ` (${currency})` : '';

  return (
    <figure className="space-y-3" aria-label={`Gráfico: ${chart.series.map((s) => s.label).join(', ')} por ${xColumn?.label ?? chart.x}`}>
      {chart.type === 'line' ? (
        <LineChart points={points.slice(-MAX_LINE_POINTS)} chart={chart} format={format} />
      ) : chart.type === 'pie' ? (
        <PieChart points={points} chart={chart} format={format} />
      ) : (
        <BarChart points={points} chart={chart} stacked={chart.type === 'stacked-bar'} format={format} />
      )}
      <figcaption className="text-xs text-muted">
        {chart.series.length === 1 ? `${chart.series[0]?.label}${unit}` : `Valores${unit}`} por {xColumn?.label?.toLowerCase() ?? 'grupo'}
        {chart.limit && points.length > chart.limit && chart.type !== 'line' ? ` · ${chart.limit} maiores de ${points.length}` : ''}
      </figcaption>
    </figure>
  );
}

// ─── Barras horizontais (agrupadas ou empilhadas) ────────────────────────────

function BarChart({ points, chart, stacked, format }: { points: Point[]; chart: ChartSpec; stacked: boolean; format: (v: number) => string }) {
  const { ref, tip, show, hide } = useTooltip();
  const total = (p: Point) => p.values.reduce((s, v) => s + Math.max(v, 0), 0);
  const limit = chart.limit ?? 20;
  const visible = points.length > limit ? [...points].sort((a, b) => total(b) - total(a)).slice(0, limit) : points;
  const max = Math.max(...visible.map((p) => (stacked ? total(p) : Math.max(...p.values.map((v) => Math.max(v, 0))))), 1);
  const multi = chart.series.length > 1;

  const tooltip = (p: Point) => (
    <div className="space-y-0.5">
      <p className="font-medium">{p.label}</p>
      {chart.series.map((s, i) => (
        <p key={s.key} className="flex items-center gap-1.5 tabular-nums">
          <span className={cn('inline-block size-2 rounded-sm', pick(SERIES_BG, i))} aria-hidden />
          {s.label}: {format(at(p.values, i))}
        </p>
      ))}
    </div>
  );

  return (
    <div ref={ref} className="relative space-y-3" onMouseLeave={hide}>
      {multi && <Legend items={chart.series.map((s, i) => ({ label: s.label, className: pick(SERIES_BG, i) }))} />}
      <ul className="space-y-2">
        {visible.map((p) => (
          <li
            key={p.label}
            className="grid grid-cols-[minmax(6rem,12rem)_1fr] items-center gap-3 rounded-md px-1 py-0.5 hover:bg-surface-muted/60"
            onMouseMove={(e) => show(e, tooltip(p))}
          >
            <span className="truncate text-xs text-muted" title={p.label}>
              {p.label}
            </span>
            {stacked ? (
              <div className="flex items-center gap-2">
                <div className="flex h-4 items-center gap-0.5" style={{ width: `${(total(p) / max) * 85}%` }}>
                  {p.values.map((v, i) =>
                    v > 0 ? (
                      <span
                        key={chart.series[i]?.key ?? i}
                        className={cn('h-full first:rounded-l-none last:rounded-r', pick(SERIES_BG, i))}
                        style={{ width: `${(v / total(p)) * 100}%`, minWidth: 2 }}
                      />
                    ) : null,
                  )}
                </div>
                <span className="text-xs whitespace-nowrap text-foreground tabular-nums">{format(total(p))}</span>
              </div>
            ) : (
              <div className="space-y-0.5">
                {p.values.map((v, i) => (
                  <div key={chart.series[i]?.key ?? i} className="flex items-center gap-2">
                    <span
                      className={cn('rounded-r', multi ? 'h-2.5' : 'h-4', pick(SERIES_BG, i))}
                      style={{ width: `${(Math.max(v, 0) / max) * 85}%`, minWidth: v > 0 ? 2 : 0 }}
                    />
                    <span className="text-xs whitespace-nowrap text-foreground tabular-nums">{format(v)}</span>
                  </div>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <Tooltip tip={tip} />
    </div>
  );
}

// ─── Linha ───────────────────────────────────────────────────────────────────

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => entry && setWidth(Math.max(280, Math.floor(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) return [min];
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? 10 * mag;
  const ticks: number[] = [];
  for (let v = Math.floor(min / step) * step; v <= max + step / 2; v += step) ticks.push(Number(v.toFixed(10)));
  return ticks;
}

function LineChart({ points, chart, format }: { points: Point[]; chart: ChartSpec; format: (v: number) => string }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 220;
  const pad = { top: 12, right: 16, bottom: 28, left: 56 };
  const all = points.flatMap((p) => p.values);
  const ticks = niceTicks(Math.min(0, ...all), Math.max(...all, 1));
  const yMin = ticks[0] ?? 0;
  const yTop = ticks[ticks.length - 1] ?? 1;
  const yMax = yTop === yMin ? yMin + 1 : yTop;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => pad.top + innerH - ((v - yMin) / (yMax - yMin)) * innerH;
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(innerW / 90))));

  const onMove = (e: MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const rel = e.clientX - box.left - pad.left;
    const i = points.length === 1 ? 0 : Math.round((rel / innerW) * (points.length - 1));
    setHover(Math.min(points.length - 1, Math.max(0, i)));
  };
  const h = hover === null ? null : (points[hover] ?? null);

  return (
    <div ref={ref} className="relative space-y-2">
      {chart.series.length > 1 && <Legend items={chart.series.map((s, i) => ({ label: s.label, className: pick(SERIES_BG, i) }))} />}
      <svg width={width} height={height} role="img" aria-label="Gráfico de linhas" onMouseMove={onMove} onMouseLeave={() => setHover(null)} className="block">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="stroke-border" strokeWidth={1} />
            <text x={pad.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[11px] tabular-nums">
              {formatCompact(t)}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          i % labelEvery === 0 ? (
            <text key={`${p.label}-${i}`} x={x(i)} y={height - 8} textAnchor="middle" className="fill-muted text-[11px]">
              {p.label.length > 14 ? `${p.label.slice(0, 13)}…` : p.label}
            </text>
          ) : null,
        )}
        {chart.series.map((s, si) => (
          <path
            key={s.key}
            d={points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(at(p.values, si)).toFixed(1)}`).join(' ')}
            fill="none"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            className={pick(SERIES_STROKE, si)}
          />
        ))}
        {chart.series.map((s, si) => {
          const last = points.length - 1;
          return (
            <circle key={`end-${s.key}`} cx={x(last)} cy={y(at(points[last]?.values ?? [], si))} r={4} strokeWidth={2} className={cn('stroke-surface', pick(SERIES_FILL, si))} />
          );
        })}
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} className="stroke-muted" strokeWidth={1} />
            {chart.series.map((s, si) => (
              <circle key={s.key} cx={x(hover)} cy={y(at(h.values, si))} r={4} strokeWidth={2} className={cn('stroke-surface', pick(SERIES_FILL, si))} />
            ))}
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <Tooltip
          tip={{
            x: Math.min(Math.max(x(hover), 90), width - 90),
            y: pad.top + 10,
            content: (
              <div className="space-y-0.5">
                <p className="font-medium">{h.label}</p>
                {chart.series.map((s, i) => (
                  <p key={s.key} className="flex items-center gap-1.5 tabular-nums">
                    <span className={cn('inline-block size-2 rounded-sm', pick(SERIES_BG, i))} aria-hidden />
                    {s.label}: {format(at(h.values, i))}
                  </p>
                ))}
              </div>
            ),
          }}
        />
      )}
    </div>
  );
}

// ─── Circular (parte do todo) ────────────────────────────────────────────────

function PieChart({ points, chart, format }: { points: Point[]; chart: ChartSpec; format: (v: number) => string }) {
  const { ref, tip, show, hide } = useTooltip();
  const positive = points.map((p) => ({ label: p.label, value: Math.max(at(p.values, 0), 0) })).filter((p) => p.value > 0);
  const sorted = [...positive].sort((a, b) => b.value - a.value);
  const max = Math.min(chart.limit ?? MAX_PIE_SLICES, MAX_PIE_SLICES);
  const slices: Array<{ label: string; value: number }> = sorted.length > max ? [...sorted.slice(0, max - 1), { label: 'Outros', value: sorted.slice(max - 1).reduce((s, p) => s + p.value, 0) }] : sorted;
  const total = slices.reduce((s, p) => s + p.value, 0) || 1;
  const r = 70;
  const inner = 44;
  const size = 2 * r + 8;
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((sum, p) => sum + p.value, 0));
  const arcs = slices.map((s, i) => {
    const a0 = -Math.PI / 2 + ((starts[i] ?? 0) / total) * Math.PI * 2;
    const a1 = a0 + (s.value / total) * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const c = size / 2;
    const p = (rad: number, a: number) => `${(c + rad * Math.cos(a)).toFixed(2)},${(c + rad * Math.sin(a)).toFixed(2)}`;
    const full = slices.length === 1;
    const d = full
      ? `M${c - r},${c} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0 M${c - inner},${c} a${inner},${inner} 0 1,1 ${2 * inner},0 a${inner},${inner} 0 1,1 ${-2 * inner},0`
      : `M${p(r, a0)} A${r},${r} 0 ${large} 1 ${p(r, a1)} L${p(inner, a1)} A${inner},${inner} 0 ${large} 0 ${p(inner, a0)} Z`;
    const other = s.label === 'Outros' && i === slices.length - 1 && sorted.length > max;
    return { ...s, d, fill: other ? OTHER_FILL : pick(SERIES_FILL, i), bg: other ? OTHER_BG : pick(SERIES_BG, i) };
  });

  return (
    <div ref={ref} className="relative flex flex-wrap items-center gap-6" onMouseLeave={hide}>
      <svg width={size} height={size} role="img" aria-label="Gráfico circular" className="shrink-0">
        {arcs.map((a) => (
          <path
            key={a.label}
            d={a.d}
            fillRule="evenodd"
            strokeWidth={2}
            className={cn('stroke-surface', a.fill)}
            onMouseMove={(e) => show(e, `${a.label}: ${format(a.value)} (${formatValue((a.value / total) * 100, 'percent', 1)})`)}
          />
        ))}
      </svg>
      <ul className="min-w-48 flex-1 space-y-1.5 text-sm">
        {arcs.map((a) => (
          <li key={a.label} className="flex items-center gap-2">
            <span className={cn('inline-block size-2.5 shrink-0 rounded-sm', a.bg)} aria-hidden />
            <span className="min-w-0 flex-1 truncate text-foreground">{a.label}</span>
            <span className="text-muted tabular-nums">{formatValue((a.value / total) * 100, 'percent', 1)}</span>
            <span className="w-28 text-right text-foreground tabular-nums">{format(a.value)}</span>
          </li>
        ))}
      </ul>
      <Tooltip tip={tip} />
    </div>
  );
}
