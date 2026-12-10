'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Checkbox, Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { cn } from '@/lib/utils';
import { confirmTwoFactorSetupLogin } from '../actions/two-factor-login';
import { RecoveryCodes } from './RecoveryCodes';
import { TwoFactorSetupPanel } from './TwoFactorSetupPanel';

interface Props {
  qrDataUrl: string;
  secret: string;
  accountName: string;
  next?: string;
}

/** UC-A01 1.3 — onboarding no primeiro login com 2FA obrigatório; depois mostra os códigos de recuperação. */
export function TwoFactorOnboardingForm({ qrDataUrl, secret, accountName, next }: Props) {
  const [state, formAction] = useActionState(confirmTwoFactorSetupLogin, null);
  const [saved, setSaved] = useState(false);

  if (state?.ok && state.data) {
    return (
      <div className="space-y-4">
        <Alert tone="success">Verificação em dois passos ativada.</Alert>
        <RecoveryCodes codes={state.data.recoveryCodes} />
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={saved} onChange={(e) => setSaved(e.target.checked)} /> Guardei os códigos num local seguro
        </label>
        <Link
          href={state.data.next}
          aria-disabled={!saved}
          className={cn(buttonVariants({ size: 'lg' }), 'w-full', !saved && 'pointer-events-none opacity-50')}
        >
          Continuar
        </Link>
      </div>
    );
  }

  const error = state && !state.ok ? state.fieldErrors?.code : undefined;
  return (
    <div className="space-y-5">
      <TwoFactorSetupPanel qrDataUrl={qrDataUrl} secret={secret} accountName={accountName} />
      <form action={formAction} className="space-y-4" noValidate>
        {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
        <input type="hidden" name="next" value={next ?? ''} />
        <Field label="Código de 6 dígitos" htmlFor="code" error={error}>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            className="text-center font-mono text-lg tracking-[0.5em]"
            aria-invalid={!!error}
          />
        </Field>
        <SubmitButton className="w-full" size="lg" pendingLabel="A confirmar…">
          Confirmar e entrar
        </SubmitButton>
      </form>
    </div>
  );
}
