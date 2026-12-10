import { Lock } from 'lucide-react';
import Link from 'next/link';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import type { AuditEvent, AuditMode } from '../types';
import { ResultBadge, SeverityBadge, auditBasePath, entityHref, formatAuditDateTime } from './audit-ui';

interface AuditTableProps {
  rows: AuditEvent[];
  mode: AuditMode;
  timeZone: string;
  /** Link "filtrar por este utilizador" */
  userHref: (userId: string) => string;
  /** Query string atual (para regressar à lista a partir do detalhe) */
  backQuery: string;
}

/** UC-A05 — lista de eventos (mais recentes primeiro). */
export function AuditTable({ rows, mode, timeZone, userHref, backQuery }: AuditTableProps) {
  const base = auditBasePath(mode);
  return (
    <Table>
      <THead>
        <TR className="hover:bg-transparent">
          <TH>Data/Hora</TH>
          {mode === 'platform' && <TH>Organização</TH>}
          <TH>Utilizador</TH>
          <TH>Ação</TH>
          <TH>Entidade</TH>
          <TH>Resultado</TH>
          <TH>Criticidade</TH>
          <TH>IP</TH>
          <TH>
            <span className="sr-only">Detalhe</span>
          </TH>
        </TR>
      </THead>
      <TBody>
        {rows.map((r) => {
          const link = entityHref(mode, r.entityType, r.entityId, r.entityName);
          const entityText = r.entityName ?? (r.entityId ? `${r.entityId.slice(0, 8)}…` : null);
          const detailHref = `${base}/${r.id}${backQuery ? `?voltar=${encodeURIComponent(backQuery)}` : ''}`;
          return (
            <TR key={r.id}>
              <TD className="whitespace-nowrap tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  {formatAuditDateTime(r.createdAt, timeZone)}
                  {r.sealed && <Lock className="size-3 text-muted" aria-label="Selado na cadeia de integridade" />}
                </span>
              </TD>
              {mode === 'platform' && <TD className="max-w-40 truncate">{r.organization ? (r.organization.name ?? '—') : <span className="text-muted">Plataforma</span>}</TD>}
              <TD className="max-w-56">
                {r.user ? (
                  <div className="min-w-0">
                    {r.user.id ? (
                      <Link href={userHref(r.user.id)} className="block truncate font-medium text-link hover:underline" title="Filtrar por este utilizador">
                        {r.user.name ?? r.user.email}
                      </Link>
                    ) : (
                      <span className="block truncate font-medium">{r.user.name ?? r.user.email}</span>
                    )}
                    {r.user.name && r.user.email && <span className="block truncate text-xs text-muted">{r.user.email}</span>}
                  </div>
                ) : (
                  <span className="text-muted">Sistema</span>
                )}
              </TD>
              <TD className="min-w-48">
                <Link href={detailHref} className="font-medium hover:text-link hover:underline">
                  {r.actionLabel}
                </Link>
                <span className="block text-xs text-muted">{r.categoryLabel}</span>
              </TD>
              <TD className="max-w-56">
                <span className="block text-xs text-muted">{r.entityLabel}</span>
                {entityText &&
                  (link ? (
                    <Link href={link} className="block truncate text-link hover:underline">
                      {entityText}
                    </Link>
                  ) : (
                    <span className="block truncate">{entityText}</span>
                  ))}
              </TD>
              <TD>
                <ResultBadge result={r.result} />
              </TD>
              <TD>
                <SeverityBadge severity={r.severity} />
              </TD>
              <TD className="whitespace-nowrap text-muted tabular-nums">{r.ip ?? '—'}</TD>
              <TD className="text-right">
                <Link href={detailHref} className="text-sm text-link hover:underline">
                  Detalhe
                </Link>
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
