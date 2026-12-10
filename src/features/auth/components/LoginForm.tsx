'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { ROUTES } from '@/constants/routes';
import { login } from '../actions/login';

interface LoginFormProps {
  next?: string;
  notice?: string;
  noticeTone?: 'info' | 'success' | 'error';
}

export function LoginForm({ next, notice, noticeTone = 'info' }: LoginFormProps) {
  const [state, formAction] = useActionState(login, null);
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {notice && !state && <Alert tone={noticeTone}>{notice}</Alert>}
      {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
      <input type="hidden" name="next" value={next ?? ''} />
      <Field label="Email" htmlFor="email" error={fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          aria-invalid={!!fieldErrors?.email}
          aria-describedby={fieldErrors?.email ? 'email-error' : undefined}
        />
      </Field>
      <div className="space-y-1.5">
        <Field label="Palavra-passe" htmlFor="password" error={fieldErrors?.password}>
          <Input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={!!fieldErrors?.password} />
        </Field>
        <div className="text-right">
          <Link href={ROUTES.forgotPassword} className="text-sm font-medium text-link hover:underline">
            Esqueci a password
          </Link>
        </div>
      </div>
      <SubmitButton className="w-full" size="lg" pendingLabel="A entrar…">
        Entrar
      </SubmitButton>
    </form>
  );
}
