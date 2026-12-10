'use client';

import { Pause, Play, Send, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { formatDateTime } from '@/lib/utils';
import { deleteReportSchedule, runReportScheduleNow, setReportScheduleActive, type ReportCommandResult } from '../actions/report-actions';
import { FORMAT_LABELS, FREQUENCY_LABELS, WEEKDAY_LABELS, type ReportSchedule } from '../types';

function when(s: ReportSchedule): string {
  const hour = `${String(s.hour).padStart(2, '0')}:00`;
  if (s.frequency === 'WEEKLY') return `${WEEKDAY_LABELS[s.dayOfWeek ?? 1]} às ${hour}`;
  if (s.frequency === 'MONTHLY') return `Dia ${s.dayOfMonth} às ${hour}`;
  return `Todos os dias às ${hour}`;
}

/** UC-S12 A1 — Lista de agendamentos: ativar/desativar, executar agora, eliminar. */
export function ScheduleList({ schedules, showOwner }: { schedules: ReportSchedule[]; showOwner: boolean }) {
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const act = (id: string, action: () => Promise<ReportCommandResult>) => {
    setBusy(id);
    setFeedback(null);
    startTransition(async () => {
      const result = await action();
      setFeedback(result.ok ? { ok: true, text: result.message ?? 'Feito' } : { ok: false, text: result.error });
      setBusy(null);
    });
  };

  return (
    <div className="space-y-3">
      {feedback && <Alert tone={feedback.ok ? 'success' : 'error'}>{feedback.text}</Alert>}
      <Table>
        <THead>
          <tr>
            <TH>Agendamento</TH>
            <TH>Relatório</TH>
            <TH>Periodicidade</TH>
            <TH>Formato</TH>
            <TH>Destinatários</TH>
            {showOwner && <TH>Dono</TH>}
            <TH>Próximo envio</TH>
            <TH>Último envio</TH>
            <TH className="text-right">Ações</TH>
          </tr>
        </THead>
        <TBody>
          {schedules.map((s) => (
            <TR key={s.id} className={s.active ? undefined : 'opacity-70'}>
              <TD className="font-medium">
                {s.name}
                {!s.active && (
                  <Badge tone="neutral" className="ml-2">
                    Inativo
                  </Badge>
                )}
              </TD>
              <TD>
                <Link href={`${ROUTES.reports}/${s.reportKey}`} className="text-link hover:underline">
                  {s.reportTitle}
                </Link>
              </TD>
              <TD className="whitespace-nowrap">
                {FREQUENCY_LABELS[s.frequency]} · {when(s)}
              </TD>
              <TD>{FORMAT_LABELS[s.format]}</TD>
              <TD className="max-w-56 truncate" title={s.recipients.map((r) => r.name).join(', ')}>
                {s.recipients.map((r) => r.name).join(', ')}
              </TD>
              {showOwner && <TD>{s.ownerName}</TD>}
              <TD className="whitespace-nowrap">{s.active ? formatDateTime(s.nextRunAt) : '—'}</TD>
              <TD className="whitespace-nowrap">
                {s.lastRunAt ? (
                  <span className="inline-flex items-center gap-2">
                    {formatDateTime(s.lastRunAt)}
                    <Badge tone={s.lastStatus === 'SUCCESS' ? 'ok' : 'out'} title={s.lastError ?? undefined}>
                      {s.lastStatus === 'SUCCESS' ? 'Enviado' : 'Falhou'}
                    </Badge>
                  </span>
                ) : (
                  '—'
                )}
              </TD>
              <TD>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" disabled={pending && busy === s.id} onClick={() => act(s.id, () => runReportScheduleNow(s.id))} title="Gerar e enviar agora">
                    <Send aria-hidden /> Enviar agora
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={pending && busy === s.id}
                    onClick={() => act(s.id, () => setReportScheduleActive(s.id, !s.active))}
                    aria-label={s.active ? 'Desativar' : 'Ativar'}
                    title={s.active ? 'Desativar' : 'Ativar'}
                  >
                    {s.active ? <Pause aria-hidden /> : <Play aria-hidden />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={pending && busy === s.id}
                    onClick={() => window.confirm(`Eliminar o agendamento "${s.name}"?`) && act(s.id, () => deleteReportSchedule(s.id))}
                    aria-label="Eliminar"
                    title="Eliminar"
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
    </div>
  );
}
