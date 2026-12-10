'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { ROUTES } from '@/constants/routes';
import { requestPasswordReset } from '../actions/password';

/** UC-A02 1–5 — pedido do link de redefinição (mensagem genérica). */
export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(requestPasswordReset, null);
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  if (state?.ok) {
    return (
      <div className="space-y-4">
        <Alert tone="success">{state.message}</Alert>
        <p className="text-sm text-muted">Verifique também a pasta de spam. Pode pedir no máximo 3 links por hora.</p>
        <Link href={ROUTES.login} className="text-sm font-medium text-link hover:underline">
          Voltar ao login
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
      <Field label="Email" htmlFor="email" error={fieldErrors?.email}>
        <Input id="email" name="email" type="email" autoComplete="username" required autoFocus aria-invalid={!!fieldErrors?.email} />
      </Field>
      <SubmitButton className="w-full" size="lg" pendingLabel="A enviar…">
        Enviar link de redefinição
      </SubmitButton>
      <p className="text-center text-sm">
        <Link href={ROUTES.login} className="font-medium text-link hover:underline">
          Voltar ao login
        </Link>
      </p>
    </form>
  );
}
