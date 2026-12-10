'use client';

import { ShieldCheck, ShieldX } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { SubmitButton } from '@/components/ui/submit-button';
import { formatNumber } from '@/lib/utils';
import { verifyAuditChain } from '../actions/verify-audit';

const REASONS = {
  INDEX_GAP: 'falta um registo na sequência (registo eliminado)',
  PREV_HASH_MISMATCH: 'o elo com o registo anterior não corresponde (registos reordenados ou substituídos)',
  HASH_MISMATCH: 'o conteúdo do registo foi alterado depois de selado',
} as const;

/** UC-A05 "Imutabilidade" — verificar a cadeia de hashes (Super Admin / Administrador da Plataforma). */
export function VerifyIntegrityButton({ detailBase }: { detailBase: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(verifyAuditChain, null);
  const result = state?.ok ? state.data : undefined;

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <ShieldCheck aria-hidden /> Verificar integridade
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Verificar integridade da auditoria"
        description="Sela os registos pendentes e recalcula a cadeia de hashes SHA-256 de toda a trilha. A verificação fica registada na auditoria."
      >
        <form action={action} className="space-y-4">
          {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
          {result &&
            (result.ok ? (
              <Alert tone="success">
                Cadeia íntegra: {formatNumber(result.checked)} registos verificados
                {result.sealedNow > 0 ? ` (${formatNumber(result.sealedNow)} selados agora)` : ''}.
                {result.unsealed > 0 ? ` ${formatNumber(result.unsealed)} registos recentes ainda por selar.` : ''}
              </Alert>
            ) : (
              <Alert tone="error">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <ShieldX className="size-4" aria-hidden /> Cadeia comprometida no registo nº {result.broken?.chainIndex}
                </span>
                <br />
                {result.broken ? `Motivo: ${REASONS[result.broken.reason]}. ` : ''}
                {formatNumber(result.checked)} registos anteriores estão íntegros.{' '}
                {result.broken && (
                  <Link href={`${detailBase}/${result.broken.id}`} className="underline">
                    Ver o registo
                  </Link>
                )}
              </Alert>
            ))}
          {result?.lastHash && (
            <p className="text-xs break-all text-muted">
              Último elo (nº {result.lastIndex}): <span className="font-mono">{result.lastHash}</span>
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Fechar
            </Button>
            <SubmitButton pendingLabel="A verificar…">{result ? 'Verificar novamente' : 'Verificar agora'}</SubmitButton>
          </div>
        </form>
      </Dialog>
    </>
  );
}
