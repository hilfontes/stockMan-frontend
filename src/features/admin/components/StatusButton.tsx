'use client';

import { Power } from 'lucide-react';
import { useActionState } from 'react';
import { SubmitButton } from '@/components/ui/submit-button';
import { changeStatus } from '../actions/admin-actions';

interface StatusButtonProps {
  resource: 'business-units' | 'stock-points' | 'users';
  id: string;
  active: boolean;
  confirmMessage: string;
}

export function StatusButton({ resource, id, active, confirmMessage }: StatusButtonProps) {
  const [state, formAction] = useActionState(changeStatus, null);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (active && !window.confirm(confirmMessage)) event.preventDefault();
      }}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="resource" value={resource} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={active ? 'INACTIVE' : 'ACTIVE'} />
      {state && !state.ok && (
        <span role="alert" className="max-w-xs text-xs text-status-out">
          {state.error}
        </span>
      )}
      <SubmitButton variant={active ? 'secondary' : 'primary'} pendingLabel="A atualizar…">
        <Power aria-hidden /> {active ? 'Desativar' : 'Reativar'}
      </SubmitButton>
    </form>
  );
}
