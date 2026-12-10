'use client';

import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useRef, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { confirmProductImport, previewProductImport } from './actions';
import { IMPORT_ACTION_LABEL, type ImportAction, type ImportOutcome, type ImportPreview, type ImportRow, MAX_IMPORT_MB } from './types';

const TONE: Record<ImportAction, BadgeTone> = { CREATE: 'ok', UPDATE: 'info', UNCHANGED: 'neutral', ERROR: 'out' };
const FILTERS: Array<ImportAction | 'ALL'> = ['ALL', 'CREATE', 'UPDATE', 'ERROR', 'UNCHANGED'];
const MAX_VISIBLE = 500;

function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Relatório de erros (CSV ";" para Excel PT) gerado no browser a partir do resultado. */
function downloadErrorReport(result: ImportPreview): void {
  const lines = ['Linha;SKU;Nome;Erros'];
  for (const r of result.rows.filter((x) => x.action === 'ERROR')) {
    lines.push([String(r.row), r.sku ?? '', r.name ?? '', r.errors.join(' | ')].map(csvCell).join(';'));
  }
  const blob = new Blob([`﻿${lines.join('\r\n')}\r\n`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `erros-importacao-${result.fileName.replace(/\.[^.]+$/, '')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function RowDetails({ row }: { row: ImportRow }) {
  return (
    <div className="space-y-0.5 text-xs">
      {row.errors.map((e) => (
        <p key={e} className="text-status-out">{e}</p>
      ))}
      {row.changes.map((c) => (
        <p key={c} className="text-foreground">{c}</p>
      ))}
      {row.warnings.map((w) => (
        <p key={w} className="text-muted">{w}</p>
      ))}
      {row.action === 'CREATE' && row.errors.length === 0 && row.warnings.length === 0 && <p className="text-muted">Produto novo</p>}
    </div>
  );
}

function Summary({ result, done }: { result: ImportPreview | ImportOutcome; done: boolean }) {
  const s = result.summary;
  const items: Array<{ key: ImportAction; label: string }> = [
    { key: 'CREATE', label: done ? 'Criados' : 'Novos' },
    { key: 'UPDATE', label: done ? 'Atualizados' : 'A atualizar' },
    { key: 'UNCHANGED', label: 'Sem alterações' },
    { key: 'ERROR', label: done ? 'Não importados' : 'Com erro' },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((i) => (
        <div key={i.key} className="rounded-lg border border-border bg-surface p-3">
          <p className="text-xs text-muted">{i.label}</p>
          <p className={cn('text-2xl font-semibold', i.key === 'ERROR' && s.ERROR > 0 && 'text-status-out')}>{s[i.key]}</p>
        </div>
      ))}
    </div>
  );
}

/** UC-S05 A3 — Carregar o ficheiro, pré-visualizar e confirmar a importação. */
export function ProductImportWizard() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ImportAction | 'ALL'>('ALL');
  const [pending, startTransition] = useTransition();
  const result = outcome ?? preview;

  const rows = useMemo(() => (result ? result.rows.filter((r) => filter === 'ALL' || r.action === filter) : []), [result, filter]);
  const toImport = preview ? preview.summary.CREATE + preview.summary.UPDATE : 0;

  function reset(next: File | null) {
    setFile(next);
    setPreview(null);
    setOutcome(null);
    setError(null);
    setFilter('ALL');
  }

  function formData(): FormData | null {
    if (!file) return null;
    const fd = new FormData();
    fd.set('file', file, file.name);
    return fd;
  }

  function analyse() {
    const fd = formData();
    if (!fd) return setError('Selecione o ficheiro a importar');
    startTransition(async () => {
      const r = await previewProductImport(fd);
      if (r?.ok && r.data) {
        setPreview(r.data);
        setOutcome(null);
        setError(null);
        setFilter(r.data.summary.ERROR > 0 ? 'ERROR' : 'ALL');
      } else setError(r && !r.ok ? r.error : 'Não foi possível analisar o ficheiro');
    });
  }

  function confirm() {
    const fd = formData();
    if (!fd) return;
    startTransition(async () => {
      const r = await confirmProductImport(fd);
      if (r?.ok && r.data) {
        setOutcome(r.data);
        setError(null);
        setFilter(r.data.summary.ERROR > 0 ? 'ERROR' : 'ALL');
      } else setError(r && !r.ok ? r.error : 'Não foi possível importar o ficheiro');
    });
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>2. Carregar o ficheiro</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
              className="sr-only"
              id="import-file"
              onChange={(e) => reset(e.target.files?.[0] ?? null)}
            />
            <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={pending}>
              <FileSpreadsheet aria-hidden /> {file ? 'Escolher outro ficheiro' : 'Escolher ficheiro'}
            </Button>
            <span className="text-sm text-muted">
              {file ? `${file.name} · ${(file.size / 1024).toFixed(0)} KB` : `Excel (.xlsx) ou CSV, até ${MAX_IMPORT_MB} MB e 2000 linhas`}
            </span>
            <Button onClick={analyse} disabled={!file || pending} className="ml-auto">
              <Upload aria-hidden /> {pending && !preview ? 'A analisar…' : 'Pré-visualizar'}
            </Button>
          </div>
          {error && <Alert tone="error">{error}</Alert>}
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>{outcome ? '4. Resultado da importação' : '3. Pré-visualização'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {outcome ? (
              <Alert tone={outcome.summary.ERROR > 0 ? 'info' : 'success'}>
                Importação concluída: {outcome.created} produto(s) criado(s) e {outcome.updated} atualizado(s).
                {outcome.summary.ERROR > 0 && ` ${outcome.summary.ERROR} linha(s) não foram importadas; corrija-as no ficheiro e volte a importar.`}
              </Alert>
            ) : (
              <p className="text-sm text-muted">
                Nada foi gravado ainda. Reveja as linhas e confirme: só as linhas novas e a atualizar são importadas; as linhas com erro são ignoradas.
              </p>
            )}
            <Summary result={result} done={!!outcome} />
            {result.ignoredHeaders.length > 0 && (
              <Alert tone="info">Colunas ignoradas (cabeçalho não reconhecido): {result.ignoredHeaders.join(', ')}</Alert>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {FILTERS.map((f) => {
                const count = f === 'ALL' ? result.totalRows : result.summary[f];
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    aria-pressed={filter === f}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      filter === f ? 'border-primary bg-primary-soft text-link' : 'border-border text-muted hover:bg-surface-muted',
                    )}
                  >
                    {f === 'ALL' ? 'Todas' : IMPORT_ACTION_LABEL[f]} ({count})
                  </button>
                );
              })}
              <div className="ml-auto flex flex-wrap gap-2">
                {result.summary.ERROR > 0 && (
                  <Button variant="secondary" size="sm" onClick={() => downloadErrorReport(result)}>
                    <Download aria-hidden /> Relatório de erros (CSV)
                  </Button>
                )}
                {!outcome && (
                  <Button onClick={confirm} disabled={pending || toImport === 0}>
                    <CheckCircle2 aria-hidden /> {pending ? 'A importar…' : `Importar ${toImport} produto(s)`}
                  </Button>
                )}
                {outcome && (
                  <Link href={ROUTES.products.list} className={buttonVariants({ size: 'sm' })}>
                    Ver produtos
                  </Link>
                )}
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <THead>
                  <TR>
                    <TH className="w-16">Linha</TH>
                    <TH className="w-36">Resultado</TH>
                    <TH className="w-36">SKU</TH>
                    <TH>Nome</TH>
                    <TH>Detalhes</TH>
                  </TR>
                </THead>
                <TBody>
                  {rows.slice(0, MAX_VISIBLE).map((r) => (
                    <TR key={r.row}>
                      <TD className="tabular-nums text-muted">{r.row}</TD>
                      <TD>
                        <Badge tone={TONE[r.action]}>{IMPORT_ACTION_LABEL[r.action]}</Badge>
                      </TD>
                      <TD className="font-mono text-xs">{r.sku ?? (r.action === 'CREATE' ? 'automático' : '—')}</TD>
                      <TD>{r.name ?? '—'}</TD>
                      <TD>
                        <RowDetails row={r} />
                      </TD>
                    </TR>
                  ))}
                  {rows.length === 0 && (
                    <TR>
                      <TD colSpan={5} className="py-6 text-center text-muted">
                        Sem linhas neste filtro
                      </TD>
                    </TR>
                  )}
                </TBody>
              </Table>
            </div>
            {rows.length > MAX_VISIBLE && (
              <p className="text-xs text-muted">A mostrar as primeiras {MAX_VISIBLE} de {rows.length} linhas deste filtro.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
