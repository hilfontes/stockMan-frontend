'use client';

import { useActionState, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { cancelTwoFactorLogin, verifyTwoFactorLogin } from '../actions/two-factor-login';

/** UC-A01 passos 4–6 — código da aplicação autenticadora ou código de recuperação. */
export function TwoFactorLoginForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState(verifyTwoFactorLogin, null);
  const [recovery, setRecovery] = useState(false);
  const error = state && !state.ok ? state.fieldErrors?.code : undefined;

  return (
    <div className="space-y-4">
      <form action={formAction} className="space-y-4" noValidate>
        {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
        <input type="hidden" name="next" value={next ?? ''} />
        {recovery ? (
          <Field label="Código de recuperação" htmlFor="code" error={error} hint="Formato XXXX-XXXX. Cada código só pode ser usado uma vez.">
            <Input
              key="recovery"
              id="code"
              name="code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              required
              autoFocus
              maxLength={12}
              className="font-mono uppercase tracking-widest"
              aria-invalid={!!error}
            />
          </Field>
        ) : (
          <Field label="Código de 6 dígitos" htmlFor="code" error={error} hint="Abra a aplicação autenticadora (Google Authenticator, Microsoft Authenticator, Authy…)">
            <Input
              key="totp"
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              className="text-center font-mono text-lg tracking-[0.5em]"
              aria-invalid={!!error}
            />
          </Field>
        )}
        <SubmitButton className="w-full" size="lg" pendingLabel="A verificar…">
          Verificar
        </SubmitButton>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Button variant="link" className="h-auto px-0" onClick={() => setRecovery((v) => !v)}>
          {recovery ? 'Usar a aplicação autenticadora' : 'Usar um código de recuperação'}
        </Button>
        <form action={cancelTwoFactorLogin}>
          <Button type="submit" variant="link" className="h-auto px-0 text-muted">
            Voltar ao login
          </Button>
        </form>
      </div>
    </div>
  );
}
