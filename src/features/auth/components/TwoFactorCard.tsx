'use client';

import { KeyRound, ShieldCheck, ShieldOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useActionState, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { formatDateTime } from '@/lib/utils';
import { confirmTwoFactor, disableTwoFactor, regenerateRecoveryCodes, startTwoFactor, type SetupView } from '../actions/security';
import type { TwoFactorStatus } from '../types';
import { RecoveryCodes } from './RecoveryCodes';
import { TwoFactorSetupPanel } from './TwoFactorSetupPanel';

type DialogKind = 'disable' | 'codes' | null;

/** UC-A01 — ativar/desativar 2FA voluntariamente e gerir os códigos de recuperação. */
export function TwoFactorCard({ status }: { status: TwoFactorStatus }) {
  const [setup, setSetup] = useState<SetupView | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, startTransition] = useTransition();
  const [dialog, setDialog] = useState<DialogKind>(null);

  if (!status.enabled) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" dot>
            Desativada
          </Badge>
          {status.mandatory && <Badge tone="low">Obrigatória na sua Organização</Badge>}
        </div>
        <p className="text-sm text-muted">
          Além da password, é pedido um código de 6 dígitos gerado por uma aplicação autenticadora no telemóvel. Protege a conta mesmo que a
          password seja descoberta.
        </p>
        {startError && <Alert tone="error">{startError}</Alert>}
        {setup ? (
          <EnableFlow setup={setup} onCancel={() => setSetup(null)} />
        ) : (
          <Button
            disabled={starting}
            onClick={() =>
              startTransition(async () => {
                const result = await startTwoFactor();
                if (result?.ok && result.data) {
                  setSetup(result.data);
                  setStartError(null);
                } else if (result && !result.ok) setStartError(result.error);
              })
            }
          >
            <ShieldCheck aria-hidden /> {starting ? 'A preparar…' : 'Ativar verificação em dois passos'}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="ok" dot>
          Ativa
        </Badge>
        {status.mandatory && <Badge tone="info">Obrigatória</Badge>}
        <span className="text-xs text-muted">desde {formatDateTime(status.enabledAt)}</span>
      </div>
      {status.lockedUntil && (
        <Alert tone="error">Demasiadas tentativas de código: a verificação está bloqueada até {formatDateTime(status.lockedUntil)}.</Alert>
      )}
      <p className="text-sm text-muted">
        Códigos de recuperação por usar: <strong className="text-foreground">{status.recoveryCodesRemaining}</strong>
        {status.recoveryCodesRemaining <= 3 && ' — recomendamos gerar novos.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setDialog('codes')}>
          <KeyRound aria-hidden /> Gerar novos códigos de recuperação
        </Button>
        {!status.mandatory && (
          <Button variant="secondary" className="text-status-out" onClick={() => setDialog('disable')}>
            <ShieldOff aria-hidden /> Desativar
          </Button>
        )}
      </div>
      {status.mandatory && <p className="text-xs text-muted">A verificação em dois passos é obrigatória para a sua conta e não pode ser desativada.</p>}
      {dialog === 'disable' && <DisableDialog onClose={() => setDialog(null)} />}
      {dialog === 'codes' && <RegenerateDialog onClose={() => setDialog(null)} />}
    </div>
  );
}

function EnableFlow({ setup, onCancel }: { setup: SetupView; onCancel: () => void }) {
  const [state, action] = useActionState(confirmTwoFactor, null);
  const router = useRouter();
  if (state?.ok && state.data) {
    return (
      <div className="space-y-3">
        <Alert tone="success">{state.message}</Alert>
        <RecoveryCodes codes={state.data} />
        <Button onClick={() => router.refresh()}>Concluir</Button>
      </div>
    );
  }
  const error = state && !state.ok ? state.fieldErrors?.code : undefined;
  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <TwoFactorSetupPanel qrDataUrl={setup.qrDataUrl} secret={setup.secret} accountName={setup.accountName} />
      <form action={action} className="flex flex-wrap items-end gap-2" noValidate>
        <Field label="Código de 6 dígitos" htmlFor="enable-code" error={error} className="w-48">
          <Input id="enable-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required className="font-mono tracking-widest" aria-invalid={!!error} />
        </Field>
        <SubmitButton pendingLabel="A confirmar…">Confirmar</SubmitButton>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </form>
    </div>
  );
}

function DisableDialog({ onClose }: { onClose: () => void }) {
  const [state, action] = useActionState(disableTwoFactor, null);
  const e = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <Dialog open onClose={onClose} title="Desativar a verificação em dois passos" description="Confirme com a password e um código da aplicação (ou de recuperação).">
      {state?.ok ? (
        <div className="space-y-4">
          <Alert tone="success">{state.message}</Alert>
          <div className="flex justify-end">
            <Button onClick={onClose}>Fechar</Button>
          </div>
        </div>
      ) : (
        <form action={action} className="space-y-4" noValidate>
          {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
          <Field label="Password" htmlFor="disable-password" required error={e?.password}>
            <Input id="disable-password" name="password" type="password" autoComplete="current-password" required />
          </Field>
          <Field label="Código" htmlFor="disable-code" required error={e?.code}>
            <Input id="disable-code" name="code" autoComplete="one-time-code" required maxLength={12} className="font-mono tracking-widest" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <SubmitButton variant="danger" pendingLabel="A desativar…">
              Desativar
            </SubmitButton>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function RegenerateDialog({ onClose }: { onClose: () => void }) {
  const [state, action] = useActionState(regenerateRecoveryCodes, null);
  const e = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <Dialog open onClose={onClose} title="Novos códigos de recuperação" description="Os códigos anteriores deixam de funcionar.">
      {state?.ok && state.data ? (
        <div className="space-y-4">
          <RecoveryCodes codes={state.data} />
          <div className="flex justify-end">
            <Button onClick={onClose}>Concluir</Button>
          </div>
        </div>
      ) : (
        <form action={action} className="space-y-4" noValidate>
          {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
          <Field label="Password" htmlFor="codes-password" required error={e?.password}>
            <Input id="codes-password" name="password" type="password" autoComplete="current-password" required />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <SubmitButton pendingLabel="A gerar…">Gerar códigos</SubmitButton>
          </div>
        </form>
      )}
    </Dialog>
  );
}
