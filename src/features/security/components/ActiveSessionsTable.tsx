'use client';

import { LogOut, Monitor, MoreHorizontal, Smartphone, UserX } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, MenuItem } from '@/components/ui/dropdown-menu';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROLE_LABELS } from '@/constants/navigation';
import { describeUserAgent, isMobileUserAgent } from '@/features/auth/format';
import { formatDateTime } from '@/lib/utils';
import { forceEndSession, forceEndUserSessions } from '../actions/security-admin-actions';
import type { ActiveSession } from '../types';
import { ReasonDialog } from './ReasonDialog';

type Pending = { kind: 'session' | 'user'; session: ActiveSession } | null;

/** UC-A03 4 — sessões ativas com logout forçado (uma sessão ou todas as do utilizador). */
export function ActiveSessionsTable({ sessions, showOrganization }: { sessions: ActiveSession[]; showOrganization?: boolean }) {
  const [pending, setPending] = useState<Pending>(null);

  return (
    <>
      <Table>
        <THead>
          <tr>
            <TH>Utilizador</TH>
            <TH>{showOrganization ? 'Organização' : 'UN'}</TH>
            <TH>Dispositivo</TH>
            <TH>Endereço IP</TH>
            <TH>Início</TH>
            <TH>Última atividade</TH>
            <TH className="w-12" />
          </tr>
        </THead>
        <TBody>
          {sessions.map((s) => {
            const Icon = isMobileUserAgent(s.userAgent) ? Smartphone : Monitor;
            return (
              <TR key={s.id}>
                <TD>
                  <p className="font-medium">{s.userName}</p>
                  <p className="text-xs text-muted">
                    {s.userEmail} · {ROLE_LABELS[s.role]}
                  </p>
                </TD>
                <TD className="text-muted">{showOrganization ? (s.organizationName ?? 'Plataforma') : (s.businessUnitName ?? 'Todas')}</TD>
                <TD>
                  <span className="flex items-center gap-2">
                    <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                    <span>
                      <span className="block">{describeUserAgent(s.userAgent)}</span>
                      <span className="block text-xs text-muted">
                        {s.twoFactorMethod ? '2FA' : 'Só password'}
                        {s.extendedSessionTimeout && ' · em campo'}
                      </span>
                    </span>
                  </span>
                </TD>
                <TD className="font-mono text-xs">{s.ip ?? '—'}</TD>
                <TD className="whitespace-nowrap text-muted">{formatDateTime(s.createdAt)}</TD>
                <TD className="whitespace-nowrap">
                  <span className="block text-muted">{formatDateTime(s.lastActivityAt)}</span>
                  {s.current ? (
                    <Badge tone="info" dot>
                      A sua sessão
                    </Badge>
                  ) : s.idle ? (
                    <Badge tone="low" dot>
                      Inativa
                    </Badge>
                  ) : (
                    <Badge tone="ok" dot>
                      Ativa
                    </Badge>
                  )}
                </TD>
                <TD>
                  {!s.current && (
                    <DropdownMenu
                      trigger={({ toggle, open, id }) => (
                        <button
                          type="button"
                          onClick={toggle}
                          aria-expanded={open}
                          aria-controls={id}
                          aria-label={`Ações da sessão de ${s.userName}`}
                          className="rounded-md p-1.5 text-muted hover:bg-surface-muted"
                        >
                          <MoreHorizontal className="size-4" />
                        </button>
                      )}
                    >
                      {(close) => (
                        <div onClick={close}>
                          <MenuItem onClick={() => setPending({ kind: 'session', session: s })} className="text-status-out">
                            <LogOut /> Terminar esta sessão
                          </MenuItem>
                          <MenuItem onClick={() => setPending({ kind: 'user', session: s })} className="text-status-out">
                            <UserX /> Terminar todas as sessões do utilizador
                          </MenuItem>
                        </div>
                      )}
                    </DropdownMenu>
                  )}
                </TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
      {pending?.kind === 'session' && (
        <ReasonDialog
          title="Terminar sessão"
          description={`${pending.session.userName} — ${describeUserAgent(pending.session.userAgent)}, IP ${pending.session.ip ?? '—'}. O utilizador volta ao ecrã de login.`}
          confirmLabel="Terminar sessão"
          targetId={pending.session.id}
          action={forceEndSession}
          danger
          onClose={() => setPending(null)}
        />
      )}
      {pending?.kind === 'user' && (
        <ReasonDialog
          title="Terminar todas as sessões"
          description={`Todas as sessões ativas de ${pending.session.userName} (${pending.session.userEmail}) são terminadas.`}
          confirmLabel="Terminar todas"
          targetId={pending.session.userId}
          action={forceEndUserSessions}
          danger
          onClose={() => setPending(null)}
        />
      )}
    </>
  );
}
