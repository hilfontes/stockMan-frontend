'use client';

import { Ban, Check, FileText, Loader2, Pencil, Send, Truck, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import type { CommandResult } from '@/features/transfers/actions/transfer-actions';
import { formatMoney, formatQuantity } from '@/lib/utils';
import { runReturnCommand } from '../actions/return-actions';
import { RETURN_ROUTES } from '../routes';
import type { SupplierReturnAction, SupplierReturnDetail } from '../types';

type ReasonCommand = 'reject' | 'cancel';

const REASON_DIALOG: Record<ReasonCommand, { title: string; description: string; confirm: string }> = {
  reject: { title: 'Rejeitar devolução', description: 'A devolução não segue para o fornecedor. O motivo fica no histórico.', confirm: 'Rejeitar' },
  cancel: { title: 'Cancelar devolução', description: 'A devolução é anulada antes da saída da mercadoria; o stock não é afetado.', confirm: 'Cancelar devolução' },
};

/** UC-T10 — ações do detalhe conforme estado e perfil (decididas pela API). */
export function SupplierReturnActions({ detail, currency }: { detail: SupplierReturnDetail; currency: string }) {
  const router = useRouter();
  const id = detail.ret.id;
  const has = (a: SupplierReturnAction) => detail.actions.includes(a);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [reasonFor, setReasonFor] = useState<ReasonCommand | null>(null);
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState<'submit' | 'approve' | 'ship' | null>(null);
  const [comment, setComment] = useState('');

  const run = (command: 'submit' | 'approve' | 'reject' | 'ship' | 'cancel', options: { reason?: string; comment?: string } = {}) =>
    startTransition(async () => {
      const outcome = await runReturnCommand(id, command, options);
      setResult(outcome);
      if (outcome.ok) {
        setReasonFor(null);
        setConfirm(null);
        setReason('');
        setComment('');
        router.refresh();
      }
    });

  const confirmText = {
    submit: {
      title: 'Submeter devolução',
      description: detail.requiresApproval
        ? `O valor (${formatMoney(detail.totals.value, currency, 2)}) excede o limite da UN (${formatMoney(detail.approvalLimit, currency)}): a devolução fica a aguardar aprovação do Administrador da UN.`
        : 'É atribuído o número DEV e, estando dentro do limite da UN, a devolução fica pronta para expedição.',
      label: 'Submeter',
    },
    approve: { title: 'Aprovar devolução', description: 'A devolução fica pronta para o operador confirmar a saída.', label: 'Aprovar' },
    ship: {
      title: 'Confirmar saída para o fornecedor',
      description: `Sai do stock de ${detail.point.name}: ${formatQuantity(detail.totals.quantity)} unidade(s) em ${detail.totals.lines} linha(s). A operação é definitiva.`,
      label: 'Confirmar saída',
    },
  } as const;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {has('EDIT') && (
          <Link href={RETURN_ROUTES.edit(id)} className={buttonVariants({ variant: 'secondary' })}>
            <Pencil aria-hidden /> Editar
          </Link>
        )}
        {has('SUBMIT') && (
          <Button onClick={() => setConfirm('submit')} disabled={pending}>
            <Send aria-hidden /> Submeter
          </Button>
        )}
        {has('REJECT') && (
          <Button variant="secondary" onClick={() => setReasonFor('reject')} disabled={pending}>
            <X aria-hidden /> Rejeitar
          </Button>
        )}
        {has('APPROVE') && (
          <Button onClick={() => setConfirm('approve')} disabled={pending}>
            <Check aria-hidden /> Aprovar
          </Button>
        )}
        {has('SHIP') && (
          <Button onClick={() => setConfirm('ship')} disabled={pending}>
            <Truck aria-hidden /> Confirmar saída
          </Button>
        )}
        {has('PRINT') && (
          <Link href={RETURN_ROUTES.note(id)} className={buttonVariants({ variant: 'secondary' })} target="_blank">
            <FileText aria-hidden /> Nota de Devolução
          </Link>
        )}
        {has('CANCEL') && (
          <Button variant="secondary" onClick={() => setReasonFor('cancel')} disabled={pending}>
            <Ban aria-hidden /> Cancelar
          </Button>
        )}
      </div>
      {result && !confirm && !reasonFor && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}

      {confirm && (
        <Dialog open onClose={() => setConfirm(null)} title={confirmText[confirm].title} description={confirmText[confirm].description}>
          <div className="space-y-4">
            {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
            {confirm === 'approve' && (
              <Field label="Comentário" htmlFor="approve-comment">
                <Textarea id="approve-comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
              </Field>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                Voltar
              </Button>
              <Button onClick={() => run(confirm, { comment })} disabled={pending}>
                {pending && <Loader2 className="animate-spin" aria-hidden />} {confirmText[confirm].label}
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {reasonFor && (
        <Dialog open onClose={() => setReasonFor(null)} title={REASON_DIALOG[reasonFor].title} description={REASON_DIALOG[reasonFor].description}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              run(reasonFor, { reason });
            }}
          >
            {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
            <Field label="Motivo" htmlFor="return-reason" required hint="Mínimo 3 caracteres; fica no histórico da devolução">
              <Textarea id="return-reason" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={500} autoFocus />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setReasonFor(null)}>
                Voltar
              </Button>
              <Button type="submit" variant="danger" disabled={pending || reason.trim().length < 3}>
                {pending && <Loader2 className="animate-spin" aria-hidden />} {REASON_DIALOG[reasonFor].confirm}
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
