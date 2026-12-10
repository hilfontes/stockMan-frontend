'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import type { ActionState } from '@/lib/action-state';

interface ReasonDialogProps {
  title: string;
  description?: string;
  confirmLabel: string;
  targetId: string;
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>;
  danger?: boolean;
  onClose: () => void;
}

/** Ação administrativa de segurança com motivo obrigatório (registado na auditoria). */
export function ReasonDialog({ title, description, confirmLabel, targetId, action, danger, onClose }: ReasonDialogProps) {
  const [state, formAction] = useActionState(action, null);
  const error = state && !state.ok ? state.fieldErrors?.reason : undefined;

  return (
    <Dialog open onClose={onClose} title={title} description={description}>
      {state?.ok ? (
        <div className="space-y-4">
          <Alert tone="success">{state.message}</Alert>
          <div className="flex justify-end">
            <Button onClick={onClose}>Fechar</Button>
          </div>
        </div>
      ) : (
        <form action={formAction} className="space-y-4" noValidate>
          {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
          <input type="hidden" name="id" value={targetId} />
          <Field label="Motivo" htmlFor="security-reason" required error={error} hint="Mínimo 10 caracteres. Fica registado na auditoria.">
            <Textarea id="security-reason" name="reason" required minLength={10} maxLength={500} autoFocus aria-invalid={!!error} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <SubmitButton variant={danger ? 'danger' : 'primary'} pendingLabel="A processar…">
              {confirmLabel}
            </SubmitButton>
          </div>
        </form>
      )}
    </Dialog>
  );
}
