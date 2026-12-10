'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { SubmitButton } from '@/components/ui/submit-button';
import { activateAccount } from '../actions/activate-account';
import { NewPasswordFields } from './NewPasswordFields';

export function ActivateForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(activateAccount, null);
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
      <input type="hidden" name="token" value={token} />
      <NewPasswordFields errors={fieldErrors} label="Nova palavra-passe" />
      <SubmitButton className="w-full" size="lg" pendingLabel="A ativar…">
        Ativar conta
      </SubmitButton>
    </form>
  );
}
