'use client';

import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { PASSWORD_RULES } from '../schemas/auth.schema';

interface NewPasswordFieldsProps {
  errors?: Record<string, string[]>;
  label?: string;
}

/** Nova password + confirmação, com as regras da política assinaladas em tempo real (UC-A02 2.1 / A4). */
export function NewPasswordFields({ errors, label = 'Nova password' }: NewPasswordFieldsProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const mismatch = confirm.length > 0 && confirm !== password;

  return (
    <div className="space-y-4">
      <Field label={label} htmlFor="password" required>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={!!errors?.password}
          aria-describedby="password-rules"
        />
      </Field>
      <ul id="password-rules" className="space-y-1 text-xs" aria-label="Requisitos da password">
        {PASSWORD_RULES.map((rule) => {
          const ok = rule.test(password);
          const failedOnSubmit = !ok && !!errors?.password;
          return (
            <li
              key={rule.key}
              className={cn('flex items-center gap-1.5', ok ? 'text-status-ok' : failedOnSubmit ? 'text-status-out' : 'text-muted')}
            >
              {ok ? <Check className="size-3.5 shrink-0" aria-hidden /> : <X className="size-3.5 shrink-0" aria-hidden />}
              <span>
                {rule.label}
                <span className="sr-only">{ok ? ' — cumprido' : ' — em falta'}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <Field
        label="Confirmar password"
        htmlFor="confirmPassword"
        required
        error={mismatch ? ['As passwords não coincidem.'] : errors?.confirmPassword}
      >
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          aria-invalid={mismatch || !!errors?.confirmPassword}
        />
      </Field>
    </div>
  );
}
