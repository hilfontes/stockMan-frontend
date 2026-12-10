'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { formatCell, formatValue, headerLabel, isNumericType, resolveLink } from '../format';
import type { ReportColumn, ReportMatrix, ReportResult, ReportRow, ReportRowTone } from '../types';
import { ReportChart } from './ReportChart';

const TABLE_PAGE = 200;

const TONE_ROW: Record<ReportRowTone['tone'], string> = {
  warning: 'bg-status-low-soft/60 hover:bg-status-low-soft',
  danger: 'bg-status-out-soft/60 hover:bg-status-out-soft',
  success: 'bg-status-ok-soft/60 hover:bg-status-ok-soft',
};

function rowToneOf(row: ReportRow, rules: ReportRowTone[]): ReportRowTone['tone'] | null {
  for (const rule of rules) if (row[rule.key] === rule.when) return rule.tone;
  return null;
}

/** KPIs, gráfico, matriz e tabela com totais de um resultado (genérico para qualquer definição). */
export function ReportResultView({ result, currency }: { result: ReportResult; currency: string }) {
  const hasRows = result.rows.length > 0;
  return (
    <div className="space-y-4">
      {!!result.kpis?.length && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {result.kpis.map((k) => (
            <Card key={k.label} className="px-4 py-3">
              <p className="text-xs text-muted">{k.label}</p>
              <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
                {typeof k.value === 'number' ? formatValue(k.value, k.type ?? 'number', k.type === 'money' ? 0 : undefined) : k.value}
                {k.type === 'money' && typeof k.value === 'number' && <span className="ml-1 text-xs font-normal text-muted">{currency}</span>}
              </p>
            </Card>
          ))}
        </div>
      )}

      {hasRows && result.chart && (
        <Card className="p-5">
          <ReportChart chart={result.chart} rows={result.rows} columns={result.columns} currency={currency} />
        </Card>
      )}

      {hasRows && result.matrix && <MatrixView matrix={result.matrix} rows={result.rows} columns={result.columns} currency={currency} />}

      <Card>
        {hasRows ? <ResultTable result={result} currency={currency} /> : <EmptyState title="Sem resultados" description="Não há dados para os filtros indicados. Alargue o período ou remova filtros." />}
      </Card>

      {!!result.notes?.length && (
        <ul className="space-y-1 text-xs text-muted">
          {result.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ResultTable({ result, currency }: { result: ReportResult; currency: string }) {
  const [shown, setShown] = useState(TABLE_PAGE);
  const rules = result.rowTone ? (Array.isArray(result.rowTone) ? result.rowTone : [result.rowTone]) : [];
  const totals = result.totals && Object.keys(result.totals).length ? result.totals : null;
  const firstColumn = result.columns[0]?.key;
  const rows = result.rows.slice(0, shown);

  return (
    <>
      <Table>
        <THead>
          <tr>
            {result.columns.map((c) => (
              <TH key={c.key} className={cn(isNumericType(c.type) && 'text-right')}>
                {headerLabel(c, currency)}
              </TH>
            ))}
          </tr>
        </THead>
        <TBody>
          {rows.map((row, i) => {
            const tone = rowToneOf(row, rules);
            return (
              <TR key={i} className={tone ? TONE_ROW[tone] : undefined}>
                {result.columns.map((c) => (
                  <Cell key={c.key} column={c} row={row} currency={currency} />
                ))}
              </TR>
            );
          })}
        </TBody>
        {totals && (
          <tfoot className="border-t-2 border-border bg-surface-muted/60 font-semibold">
            <tr>
              {result.columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-2.5 whitespace-nowrap', isNumericType(c.type) && 'text-right tabular-nums')}>
                  {c.key === firstColumn && (totals[c.key] === undefined || totals[c.key] === null)
                    ? 'Total'
                    : totals[c.key] === undefined
                      ? ''
                      : formatValue(totals[c.key], c.type, c.decimals)}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </Table>
      {result.rows.length > shown && (
        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-muted">
          <span>
            A mostrar {shown.toLocaleString('pt-PT')} de {result.rows.length.toLocaleString('pt-PT')} linhas
          </span>
          <button type="button" className="font-medium text-link hover:underline" onClick={() => setShown((s) => s + TABLE_PAGE * 5)}>
            Mostrar mais
          </button>
        </div>
      )}
    </>
  );
}

function Cell({ column, row, currency }: { column: ReportColumn; row: ReportRow; currency: string }) {
  const text = formatCell(column, row, currency);
  const href = resolveLink(column.link, row);
  const numeric = isNumericType(column.type);
  return (
    <TD className={cn('py-2', numeric ? 'text-right whitespace-nowrap tabular-nums' : 'max-w-80', column.type === 'date' || column.type === 'datetime' ? 'whitespace-nowrap' : '')}>
      {href && text !== '—' ? (
        <Link href={href} className="text-link hover:underline">
          {text}
        </Link>
      ) : (
        text
      )}
    </TD>
  );
}

/** Tabela cruzada (ex.: Origem × Destino) com totais por linha e coluna; agrupa por id quando existe. */
function MatrixView({ matrix, rows, columns, currency }: { matrix: ReportMatrix; rows: ReportRow[]; columns: ReportColumn[]; currency: string }) {
  const data = useMemo(() => {
    const rowLabels = new Map<string, string>();
    const colLabels = new Map<string, string>();
    const cells = new Map<string, number>();
    for (const r of rows) {
      const rowId = String(r[matrix.rowIdKey ?? matrix.rowKey] ?? '—');
      const colId = String(r[matrix.columnIdKey ?? matrix.columnKey] ?? '—');
      if (!rowLabels.has(rowId)) rowLabels.set(rowId, String(r[matrix.rowKey] ?? '—'));
      if (!colLabels.has(colId)) colLabels.set(colId, String(r[matrix.columnKey] ?? '—'));
      const n = Number(r[matrix.valueKey]);
      const key = `${rowId}\u0000${colId}`;
      cells.set(key, (cells.get(key) ?? 0) + (Number.isFinite(n) ? n : 0));
    }
    // nomes repetidos (ids diferentes) ficam distinguíveis
    const dedupe = (labels: Map<string, string>) => {
      const counts = new Map<string, number>();
      for (const l of labels.values()) counts.set(l, (counts.get(l) ?? 0) + 1);
      return [...labels.entries()].map(([id, label]) => ({ id, label: (counts.get(label) ?? 0) > 1 ? `${label} (${id.slice(0, 4)})` : label }));
    };
    const rowList = dedupe(rowLabels);
    const colList = dedupe(colLabels).sort((a, b) => a.label.localeCompare(b.label, 'pt'));
    rowList.sort((a, b) => a.label.localeCompare(b.label, 'pt'));
    return { rowList, colList, cells };
  }, [matrix, rows]);

  if (data.colList.length < 2 && data.rowList.length < 2) return null;
  const valueColumn = columns.find((c) => c.key === matrix.valueKey);
  const type = matrix.valueType ?? valueColumn?.type ?? 'number';
  const fmt = (n: number) => (n === 0 ? '—' : formatValue(n, type, valueColumn?.decimals));
  const cell = (r: string, c: string) => data.cells.get(`${r}\u0000${c}`) ?? 0;
  const rowTotal = (r: string) => data.colList.reduce((s, c) => s + cell(r, c.id), 0);
  const colTotal = (c: string) => data.rowList.reduce((s, r) => s + cell(r.id, c), 0);
  const grand = data.rowList.reduce((s, r) => s + rowTotal(r.id), 0);
  const columnLabel = columns.find((c) => c.key === matrix.columnKey)?.label ?? '';

  return (
    <Card>
      <div className="px-5 pt-4 pb-2 text-sm font-medium text-foreground">
        {valueColumn ? headerLabel(valueColumn, currency) : 'Valor'} · {matrix.rowLabel} × {columnLabel}
      </div>
      <Table>
        <THead>
          <tr>
            <TH>{matrix.rowLabel}</TH>
            {data.colList.map((c) => (
              <TH key={c.id} className="text-right">
                {c.label}
              </TH>
            ))}
            <TH className="text-right">Total</TH>
          </tr>
        </THead>
        <TBody>
          {data.rowList.map((r) => (
            <TR key={r.id}>
              <TD className="py-2 font-medium">{r.label}</TD>
              {data.colList.map((c) => (
                <TD key={c.id} className={cn('py-2 text-right tabular-nums', cell(r.id, c.id) === 0 && 'text-muted')}>
                  {fmt(cell(r.id, c.id))}
                </TD>
              ))}
              <TD className="py-2 text-right font-semibold tabular-nums">{fmt(rowTotal(r.id))}</TD>
            </TR>
          ))}
        </TBody>
        <tfoot className="border-t-2 border-border bg-surface-muted/60 font-semibold">
          <tr>
            <td className="px-4 py-2.5">Total</td>
            {data.colList.map((c) => (
              <td key={c.id} className="px-4 py-2.5 text-right tabular-nums">
                {fmt(colTotal(c.id))}
              </td>
            ))}
            <td className="px-4 py-2.5 text-right tabular-nums">{fmt(grand)}</td>
          </tr>
        </tfoot>
      </Table>
    </Card>
  );
}
