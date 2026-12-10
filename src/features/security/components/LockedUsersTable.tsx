'use client';

import { LockOpen } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROLE_LABELS } from '@/constants/navigation';
import { formatDateTime } from '@/lib/utils';
import { unlockUser } from '../actions/security-admin-actions';
import type { LockedUser } from '../types';
import { ReasonDialog } from './ReasonDialog';

/** UC-A04 — contas bloqueadas por tentativas falhadas, com desbloqueio (motivo obrigatório). */
export function LockedUsersTable({ users, currentUserId, showOrganization }: { users: LockedUser[]; currentUserId: string; showOrganization?: boolean }) {
  const [target, setTarget] = useState<LockedUser | null>(null);
  return (
    <>
      <Table>
        <THead>
          <tr>
            <TH>Utilizador</TH>
            {showOrganization && <TH>Organização</TH>}
            <TH>Bloqueada em</TH>
            <TH>Motivo</TH>
            <TH className="w-36" />
          </tr>
        </THead>
        <TBody>
          {users.map((u) => (
            <TR key={u.id}>
              <TD>
                <p className="font-medium">{u.name}</p>
                <p className="text-xs text-muted">
                  {u.email} · {ROLE_LABELS[u.role]}
                </p>
              </TD>
              {showOrganization && <TD className="text-muted">{u.organizationName ?? 'Plataforma'}</TD>}
              <TD className="whitespace-nowrap text-muted">{formatDateTime(u.lockedAt)}</TD>
              <TD className="text-muted">{u.lockedReason ?? '—'}</TD>
              <TD className="text-right">
                {u.id === currentUserId ? (
                  <span className="text-xs text-muted">Outro administrador</span>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => setTarget(u)}>
                    <LockOpen aria-hidden /> Desbloquear
                  </Button>
                )}
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
      {target && (
        <ReasonDialog
          title={`Desbloquear ${target.name}`}
          description="O utilizador volta a poder entrar e recebe um email com a data e o nome de quem desbloqueou."
          confirmLabel="Desbloquear conta"
          targetId={target.id}
          action={unlockUser}
          onClose={() => setTarget(null)}
        />
      )}
    </>
  );
}
