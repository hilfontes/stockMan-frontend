'use client';

import { Copy, Mail } from 'lucide-react';
import { useActionState, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { resendInvitation } from '../actions/admin-actions';

/** Link de ativação (também enviado por email) e reenvio do convite. */
export function InvitationPanel({ userId, initialUrl }: { userId: string; initialUrl?: string }) {
  const [state, formAction] = useActionState(resendInvitation, null);
  const [copied, setCopied] = useState(false);
  const url = (state?.ok ? state.data : undefined) ?? initialUrl;

  return (
    <div className="space-y-3">
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}
      {url && (
        <div className="flex gap-2">
          <label htmlFor="activation-url" className="sr-only">
            Link de ativação
          </label>
          <Input id="activation-url" readOnly value={url} className="font-mono text-xs" />
          <Button
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            }}
          >
            <Copy aria-hidden /> {copied ? 'Copiado' : 'Copiar'}
          </Button>
        </div>
      )}
      <form action={formAction}>
        <input type="hidden" name="id" value={userId} />
        <SubmitButton variant="secondary" pendingLabel="A enviar…">
          <Mail aria-hidden /> Reenviar convite
        </SubmitButton>
      </form>
    </div>
  );
}
