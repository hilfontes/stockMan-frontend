'use client';

import { KeyRound, LockOpen, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/utils';
import { forceEndUserSessions, resetUserTwoFactor, unlockUser } from '../actions/security-admin-actions';
import { ReasonDialog } from './ReasonDialog';

interface UserSecurityCardProps {
  user: { id: string; name: string; lockedAt: string | null; lockedReason: string | null; twoFactorEnabled: boolean };
  isSelf: boolean;
}

type Pending = 'unlock' | 'reset2fa' | 'sessions' | null;

/** Estado de segurança do utilizador: bloqueio (UC-A04), 2FA (UC-A01) e sessões (UC-A03). */
export function UserSecurityCard({ user, isSelf }: UserSecurityCardProps) {
  const [pending, setPending] = useState<Pending>(null);
  const close = () => setPending(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Segurança</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-medium">
              Conta{' '}
              {user.lockedAt ? (
                <Badge tone="out" dot>
                  Bloqueado
                </Badge>
              ) : (
                <Badge tone="ok" dot>
                  Desbloqueada
                </Badge>
              )}
            </p>
            {user.lockedAt && (
              <p className="mt-1 text-muted">
                Desde {formatDateTime(user.lockedAt)}
                {user.lockedReason && ` — ${user.lockedReason}`}
              </p>
            )}
          </div>
          {user.lockedAt &&
            (isSelf ? (
              <span className="text-xs text-muted">A sua conta só pode ser desbloqueada por outro administrador.</span>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => setPending('unlock')}>
                <LockOpen aria-hidden /> Desbloquear
              </Button>
            ))}
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3 border-t border-border pt-4">
          <div>
            <p className="font-medium">
              Verificação em dois passos{' '}
              {user.twoFactorEnabled ? (
                <Badge tone="ok" dot>
                  Ativa
                </Badge>
              ) : (
                <Badge dot>Não configurada</Badge>
              )}
            </p>
            {user.twoFactorEnabled && <p className="mt-1 text-muted">Reponha se o utilizador perdeu o telemóvel: terá de a configurar de novo.</p>}
          </div>
          {user.twoFactorEnabled && !isSelf && (
            <Button size="sm" variant="secondary" onClick={() => setPending('reset2fa')}>
              <KeyRound aria-hidden /> Repor 2FA
            </Button>
          )}
        </div>

        {!isSelf && (
          <div className="flex flex-wrap items-start justify-between gap-3 border-t border-border pt-4">
            <div>
              <p className="font-medium">Sessões</p>
              <p className="mt-1 text-muted">Termina todas as sessões abertas do utilizador (ex.: dispositivo perdido ou partilhado).</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setPending('sessions')}>
              <LogOut aria-hidden /> Terminar sessões
            </Button>
          </div>
        )}
      </CardContent>

      {pending === 'unlock' && (
        <ReasonDialog
          title={`Desbloquear ${user.name}`}
          description="O utilizador volta a poder entrar e recebe um email com a data e o nome de quem desbloqueou."
          confirmLabel="Desbloquear conta"
          targetId={user.id}
          action={unlockUser}
          onClose={close}
        />
      )}
      {pending === 'reset2fa' && (
        <ReasonDialog
          title="Repor verificação em dois passos"
          description="A aplicação autenticadora e os códigos de recuperação deixam de funcionar. Se o 2FA for obrigatório, o utilizador configura-o no próximo login."
          confirmLabel="Repor 2FA"
          targetId={user.id}
          action={resetUserTwoFactor}
          danger
          onClose={close}
        />
      )}
      {pending === 'sessions' && (
        <ReasonDialog
          title="Terminar todas as sessões"
          description={`Todas as sessões ativas de ${user.name} são terminadas e o utilizador volta ao ecrã de login.`}
          confirmLabel="Terminar sessões"
          targetId={user.id}
          action={forceEndUserSessions}
          danger
          onClose={close}
        />
      )}
    </Card>
  );
}
