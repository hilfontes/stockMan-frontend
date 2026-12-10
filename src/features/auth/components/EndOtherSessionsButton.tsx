'use client';

import { LogOut } from 'lucide-react';
import { useActionState } from 'react';
import { SubmitButton } from '@/components/ui/submit-button';
import { endOtherSessions } from '../actions/security';

/** UC-A03 — "Terminar as outras sessões" (mantém a sessão atual). */
export function EndOtherSessionsButton({ disabled }: { disabled?: boolean }) {
  const [state, action] = useActionState(endOtherSessions, null);
  return (
    <form
      action={action}
      className="flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        if (!window.confirm('Terminar todas as outras sessões abertas da sua conta?')) event.preventDefault();
      }}
    >
      {state && (
        <span role="status" className={state.ok ? 'text-xs text-status-ok' : 'text-xs text-status-out'}>
          {state.ok ? state.message : state.error}
        </span>
      )}
      <SubmitButton variant="secondary" size="sm" disabled={disabled} pendingLabel="A terminar…">
        <LogOut aria-hidden /> Terminar as outras sessões
      </SubmitButton>
    </form>
  );
}
