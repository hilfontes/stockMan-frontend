'use client';

import { Power } from 'lucide-react';
import { useActionState } from 'react';
import { SubmitButton } from '@/components/ui/submit-button';
import { changeProductStatus } from '../actions/product-actions';

/** UC-S05 A2 — pode ser desativado mesmo com stock; deixa de entrar em novos documentos. */
export function ProductStatusButton({ id, active }: { id: string; active: boolean }) {
  const [state, formAction] = useActionState(changeProductStatus, null);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (active && !window.confirm('Desativar o produto? Deixa de poder ser usado em novos documentos.')) event.preventDefault();
      }}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={active ? 'INACTIVE' : 'ACTIVE'} />
      {state && !state.ok && <span className="text-xs text-status-out">{state.error}</span>}
      <SubmitButton variant={active ? 'secondary' : 'primary'} pendingLabel="A atualizar…">
        <Power aria-hidden /> {active ? 'Desativar' : 'Reativar'}
      </SubmitButton>
    </form>
  );
}
