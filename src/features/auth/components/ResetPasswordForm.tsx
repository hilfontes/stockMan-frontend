'use client';

import { useActionState, useEffect, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { SubmitButton } from '@/components/ui/submit-button';
import { resetPassword } from '../actions/password';
import { NewPasswordFields } from './NewPasswordFields';

function remaining(expiresAt: string): number {
  return Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

/** UC-A02 8–12 — nova password, com contagem regressiva da validade do link (RNF 2.2). */
export function ResetPasswordForm({ token, expiresAt }: { token: string; expiresAt: string }) {
  const [state, formAction] = useActionState(resetPassword, null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  useEffect(() => {
    const tick = () => setSeconds(remaining(expiresAt));
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [expiresAt]);

  const expired = seconds === 0;
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {seconds !== null && (
        <Alert tone={expired ? 'error' : 'info'}>
          {expired
            ? 'Este link expirou. Por favor, solicite um novo reset de password.'
            : `O link expira dentro de ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} minutos.`}
        </Alert>
      )}
      {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
      <input type="hidden" name="token" value={token} />
      <NewPasswordFields errors={fieldErrors} />
      <SubmitButton className="w-full" size="lg" pendingLabel="A guardar…" disabled={expired}>
        Definir nova password
      </SubmitButton>
    </form>
  );
}
