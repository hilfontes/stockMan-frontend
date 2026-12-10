'use client';

import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Checkbox, Input, Select } from '@/components/ui/input';
import { createReportSchedule } from '../actions/report-actions';
import { FREQUENCY_LABELS, WEEKDAY_LABELS, type ReportDetail, type ReportFilters, type ReportFormat, type ReportFrequency, type ReportRecipient } from '../types';

interface ScheduleDialogProps {
  open: boolean;
  onClose: () => void;
  report: ReportDetail;
  filters: ReportFilters;
  recipients: ReportRecipient[];
  onSaved: (message: string) => void;
}

function periodDays(filters: ReportFilters): number | null {
  if (!filters.from || !filters.to) return null;
  return Math.round((Date.parse(`${filters.to}T00:00:00Z`) - Date.parse(`${filters.from}T00:00:00Z`)) / 86_400_000) + 1;
}

/** UC-S12 A1 — Agendar o envio periódico do relatório por email a destinatários internos. */
export function ScheduleDialog({ open, onClose, report, filters, recipients, onSaved }: ScheduleDialogProps) {
  const [name, setName] = useState(report.title);
  const [frequency, setFrequency] = useState<ReportFrequency>('WEEKLY');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [dayOfMonth, setDayOfMonth] = useState(1);
  const [hour, setHour] = useState(8);
  const [format, setFormat] = useState<ReportFormat>('PDF');
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const days = periodDays(filters);
  const term = search.trim().toLowerCase();
  const visible = term ? recipients.filter((r) => `${r.name} ${r.email} ${r.businessUnitName ?? ''}`.toLowerCase().includes(term)) : recipients;

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await createReportSchedule({
        reportKey: report.key,
        name,
        frequency,
        dayOfWeek: frequency === 'WEEKLY' ? dayOfWeek : undefined,
        dayOfMonth: frequency === 'MONTHLY' ? dayOfMonth : undefined,
        hour,
        format,
        recipientIds: selected,
        filters,
      });
      if (result.ok) onSaved(`Agendamento criado. Próximo envio: ${result.data?.nextRunAt ? new Date(result.data.nextRunAt).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' }) : '—'}`);
      else setError(result.error);
    });
  };

  return (
    <Dialog open={open} onClose={onClose} title="Agendar relatório" description="O ficheiro é gerado com a sua visibilidade e enviado por email aos destinatários escolhidos.">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label="Nome" htmlFor="sch-name" required>
          <Input id="sch-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Periodicidade" htmlFor="sch-frequency">
            <Select id="sch-frequency" value={frequency} onChange={(e) => setFrequency(e.target.value as ReportFrequency)}>
              {(Object.keys(FREQUENCY_LABELS) as ReportFrequency[]).map((f) => (
                <option key={f} value={f}>
                  {FREQUENCY_LABELS[f]}
                </option>
              ))}
            </Select>
          </Field>
          {frequency === 'WEEKLY' && (
            <Field label="Dia da semana" htmlFor="sch-dow">
              <Select id="sch-dow" value={dayOfWeek} onChange={(e) => setDayOfWeek(Number(e.target.value))}>
                {WEEKDAY_LABELS.slice(1).map((d, i) => (
                  <option key={d} value={i + 1}>
                    {d}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {frequency === 'MONTHLY' && (
            <Field label="Dia do mês" htmlFor="sch-dom" hint="1 a 28 (existe em todos os meses)">
              <Select id="sch-dom" value={dayOfMonth} onChange={(e) => setDayOfMonth(Number(e.target.value))}>
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Hora" htmlFor="sch-hour">
            <Select id="sch-hour" value={hour} onChange={(e) => setHour(Number(e.target.value))}>
              {Array.from({ length: 24 }, (_, h) => h).map((h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Formato" htmlFor="sch-format">
            <Select id="sch-format" value={format} onChange={(e) => setFormat(e.target.value as ReportFormat)}>
              <option value="PDF">PDF</option>
              <option value="XLSX">Excel</option>
              <option value="CSV">CSV</option>
            </Select>
          </Field>
        </div>
        {days && <Alert>Em cada envio o período é relativo: os últimos {days} dias até à data do envio.</Alert>}
        {report.filters.date && <Alert>A data do relatório é a data de cada envio.</Alert>}

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">
            Destinatários <span className="text-status-out">*</span> <span className="font-normal text-muted">({selected.length} escolhidos)</span>
          </legend>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pesquisar utilizador…" aria-label="Pesquisar destinatários" className="h-8" />
          <div className="max-h-48 overflow-y-auto rounded-lg border border-border p-1">
            {visible.map((r) => (
              <label key={r.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-muted">
                <Checkbox checked={selected.includes(r.id)} onChange={() => setSelected((s) => (s.includes(r.id) ? s.filter((x) => x !== r.id) : [...s, r.id]))} />
                <span className="min-w-0 flex-1 truncate">
                  {r.name} <span className="text-muted">· {r.email}</span>
                </span>
                {r.businessUnitName && <span className="text-xs text-muted">{r.businessUnitName}</span>}
              </label>
            ))}
            {!visible.length && <p className="px-2 py-2 text-sm text-muted">Sem utilizadores</p>}
          </div>
        </fieldset>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={pending || !selected.length || name.trim().length < 2}>
            Agendar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
