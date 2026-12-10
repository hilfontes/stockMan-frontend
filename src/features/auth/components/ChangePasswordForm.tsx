'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { changePassword } from '../actions/password';
import { NewPasswordFields } from './NewPasswordFields';

/** "Alterar password" — exige a password atual (mesma política da ativação e da redefinição). */
export function ChangePasswordForm() {
  const [state, formAction] = useActionState(changePassword, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="max-w-md space-y-4" noValidate key={state?.ok ? 'done' : 'form'}>
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}
      <Field label="Password atual" htmlFor="currentPassword" required error={errors?.currentPassword}>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required aria-invalid={!!errors?.currentPassword} />
      </Field>
      <NewPasswordFields errors={errors} />
      <SubmitButton pendingLabel="A alterar…">Alterar password</SubmitButton>
    </form>
  );
}
