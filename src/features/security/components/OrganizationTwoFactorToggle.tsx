'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { SubmitButton } from '@/components/ui/submit-button';
import { setOrganizationTwoFactor } from '../actions/security-admin-actions';

/** UC-A01 — "2FA obrigatório" para todos os utilizadores da Organização (alteração auditada). */
export function OrganizationTwoFactorToggle({ required, organizationId }: { required: boolean; organizationId?: string }) {
  const [state, formAction] = useActionState(setOrganizationTwoFactor, null);
  return (
    <form action={formAction} className="space-y-3">
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}
      {organizationId && <input type="hidden" name="id" value={organizationId} />}
      <input type="hidden" name="requireTwoFactor" value={String(!required)} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <p className="font-medium">
            2FA obrigatório:{' '}
            <span className={required ? 'text-status-ok' : 'text-muted'}>{required ? 'Ativo' : 'Desativado'}</span>
          </p>
          <p className="text-muted">
            {required
              ? 'Todos os utilizadores confirmam o login com uma aplicação autenticadora e não podem desativar o 2FA.'
              : 'Cada utilizador pode ativar o 2FA voluntariamente no seu perfil.'}
          </p>
        </div>
        <SubmitButton variant={required ? 'secondary' : 'primary'} pendingLabel="A guardar…">
          {required ? 'Tornar opcional' : 'Tornar obrigatório'}
        </SubmitButton>
      </div>
    </form>
  );
}
