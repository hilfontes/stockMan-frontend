'use client';

import { Power } from 'lucide-react';
import { useActionState } from 'react';
import { SubmitButton } from '@/components/ui/submit-button';
import { changeSupplierStatus } from '../actions/supplier-actions';

/** UC-S14 A2 — Um fornecedor inativo deixa de poder ser usado em novas receções. */
export function SupplierStatusButton({ id, active }: { id: string; active: boolean }) {
  const [state, formAction] = useActionState(changeSupplierStatus, null);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (active && !window.confirm('Desativar o fornecedor? Deixa de poder ser usado em novas receções.')) event.preventDefault();
      }}
      className="flex items-center gap-2"
    >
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
