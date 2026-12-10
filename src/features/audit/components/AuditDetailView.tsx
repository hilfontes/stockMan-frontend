import { ArrowLeft, CircleCheck, CircleX, Lock, LockOpen } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { AuditEventDetail, AuditMode } from '../types';
import { ResultBadge, SeverityBadge, auditBasePath, describeUserAgent, entityHref, formatAuditDateTime } from './audit-ui';

const MAX_ROWS = 400;

/** Achata um JSON em caminhos legíveis ("linhas[1].quantidade" → valor). */
export function flattenJson(value: unknown, prefix = '', out: Map<string, string> = new Map(), depth = 0): Map<string, string> {
  if (out.size >= MAX_ROWS) return out;
  if (value === null || value === undefined) {
    if (prefix) out.set(prefix, '—');
    return out;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) out.set(prefix || '(valor)', '[]');
    else if (value.every((v) => v === null || typeof v !== 'object')) out.set(prefix || '(valor)', value.map((v) => String(v)).join(', '));
    else value.forEach((v, i) => flattenJson(v, `${prefix}[${i + 1}]`, out, depth + 1));
    return out;
  }
  if (typeof value === 'object') {
    if (depth > 5) {
      out.set(prefix, JSON.stringify(value));
      return out;
    }
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) out.set(prefix || '(valor)', '{}');
    for (const [key, v] of entries) flattenJson(v, prefix ? `${prefix}.${key}` : key, out, depth + 1);
    return out;
  }
  out.set(prefix || '(valor)', typeof value === 'boolean' ? (value ? 'Sim' : 'Não') : String(value));
  return out;
}

function ValueDiff({ before, after }: { before: unknown; after: unknown }) {
  const hasBefore = before !== null && before !== undefined;
  const hasAfter = after !== null && after !== undefined;
  if (!hasBefore && !hasAfter) return <p className="px-5 pb-5 text-sm text-muted">Este evento não regista valores antes/depois.</p>;
  const b = flattenJson(before);
  const a = flattenJson(after);
  const keys = [...new Set([...b.keys(), ...a.keys()])];
  const changed = keys.filter((k) => b.get(k) !== a.get(k)).length;
  return (
    <>
      {hasBefore && hasAfter && <p className="px-5 pb-2 text-sm text-muted">{changed === 0 ? 'Sem diferenças.' : `${changed} campo(s) alterado(s), assinalados a azul.`}</p>}
      <Table>
        <THead>
          <TR className="hover:bg-transparent">
            <TH>Campo</TH>
            {hasBefore && <TH>Antes</TH>}
            {hasAfter && <TH>{hasBefore ? 'Depois' : 'Valores registados'}</TH>}
          </TR>
        </THead>
        <TBody>
          {keys.map((k) => {
            const diff = hasBefore && hasAfter && b.get(k) !== a.get(k);
            return (
              <TR key={k} className={cn(diff && 'bg-primary-soft/60')}>
                <TD className="font-mono text-xs whitespace-nowrap text-muted">{k}</TD>
                {hasBefore && <TD className={cn('text-sm break-all', diff && 'text-status-out line-through decoration-1')}>{b.get(k) ?? '—'}</TD>}
                {hasAfter && <TD className={cn('text-sm break-all', diff && 'font-medium text-link')}>{a.get(k) ?? '—'}</TD>}
              </TR>
            );
          })}
        </TBody>
      </Table>
      {(b.size >= MAX_ROWS || a.size >= MAX_ROWS) && <p className="px-5 py-2 text-xs text-muted">Mostrados os primeiros {MAX_ROWS} campos.</p>}
    </>
  );
}

function Field({ label, children, mono }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[11rem_1fr]">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={cn('min-w-0 text-sm break-all', mono && 'font-mono text-xs')}>{children}</dd>
    </div>
  );
}

interface AuditDetailViewProps {
  event: AuditEventDetail;
  mode: AuditMode;
  timeZone: string;
  backQuery?: string;
}

/** UC-A05 — detalhe do evento: valores antes/depois, detalhes e dados técnicos (incl. elo da cadeia). */
export function AuditDetailView({ event, mode, timeZone, backQuery }: AuditDetailViewProps) {
  const base = auditBasePath(mode);
  const back = backQuery ? `${base}?${backQuery}` : base;
  const link = entityHref(mode, event.entityType, event.entityId, event.entityName);
  const details = event.details !== null && event.details !== undefined ? flattenJson(event.details) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={event.actionLabel}
        description={`${event.categoryLabel} · ${formatAuditDateTime(event.createdAt, timeZone)} (${timeZone})`}
        actions={
          <Link href={back} className={buttonVariants({ variant: 'secondary' })}>
            <ArrowLeft aria-hidden /> Voltar à auditoria
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Evento</CardTitle>
            <div className="flex gap-2">
              <ResultBadge result={event.result} />
              <SeverityBadge severity={event.severity} />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <dl className="divide-y divide-border">
              <Field label="Utilizador">
                {event.user ? (
                  <>
                    {event.user.name ?? '—'}
                    {event.user.email && <span className="block text-muted">{event.user.email}</span>}
                  </>
                ) : (
                  'Sistema'
                )}
              </Field>
              {mode === 'platform' && <Field label="Organização">{event.organization?.name ?? 'Plataforma'}</Field>}
              <Field label="Ação">
                {event.actionLabel} <span className="font-mono text-xs text-muted">({event.action})</span>
              </Field>
              <Field label="Entidade">
                {event.entityLabel}
                {event.entityId &&
                  (link ? (
                    <Link href={link} className="ml-1 text-link hover:underline">
                      {event.entityName ?? event.entityId}
                    </Link>
                  ) : (
                    <span className="ml-1">{event.entityName ?? event.entityId}</span>
                  ))}
              </Field>
              {event.entityId && (
                <Field label="Histórico da entidade">
                  <Link href={`${base}?entityType=${event.entityType}&entityId=${encodeURIComponent(event.entityId)}&from=2000-01-01`} className="text-link hover:underline">
                    Ver todos os eventos desta entidade
                  </Link>
                </Field>
              )}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dados técnicos</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            <dl className="divide-y divide-border">
              <Field label="Data/hora (UTC)" mono>
                {event.createdAt}
              </Field>
              <Field label="Endereço IP" mono>
                {event.ip ?? '—'}
              </Field>
              <Field label="Dispositivo">
                {describeUserAgent(event.userAgent)}
                {event.userAgent && <span className="block font-mono text-xs text-muted">{event.userAgent}</span>}
              </Field>
              <Field label="Sessão" mono>
                {event.sessionId ?? '—'}
              </Field>
              <Field label="ID do registo" mono>
                {event.id} · nº {event.seq}
              </Field>
              <Field label="Cadeia de integridade">
                {event.chain.sealed ? (
                  <span className={cn('inline-flex items-center gap-1', event.chain.hashValid ? 'text-status-ok' : 'text-status-out')}>
                    <Lock className="size-4" aria-hidden /> Selado (elo nº {event.chain.chainIndex}) ·{' '}
                    {event.chain.hashValid ? (
                      <>
                        <CircleCheck className="size-4" aria-hidden /> hash válido
                      </>
                    ) : (
                      <>
                        <CircleX className="size-4" aria-hidden /> o conteúdo não corresponde ao hash
                      </>
                    )}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-muted">
                    <LockOpen className="size-4" aria-hidden /> Por selar (é selado em cerca de um minuto)
                  </span>
                )}
              </Field>
              {event.chain.hash && (
                <Field label="Hash (SHA-256)" mono>
                  {event.chain.hash}
                  <span className="mt-1 block text-muted">anterior: {event.chain.prevHash}</span>
                </Field>
              )}
            </dl>
          </CardContent>
        </Card>
      </div>

      {details && details.size > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Detalhes</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            <dl className="divide-y divide-border">
              {[...details.entries()].map(([k, v]) => (
                <Field key={k} label={k}>
                  {v}
                </Field>
              ))}
            </dl>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Valores antes / depois</CardTitle>
        </CardHeader>
        <ValueDiff before={event.before} after={event.after} />
      </Card>
    </div>
  );
}
