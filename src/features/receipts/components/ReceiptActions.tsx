'use client';

import { Ban, Check, CheckCircle2, Loader2, PackageCheck, Pencil, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Checkbox, Textarea } from '@/components/ui/input';
import type { CommandResult } from '@/features/transfers/actions/transfer-actions';
import { runReceiptCommand } from '../actions/receipt-actions';
import { RECEIPT_ROUTES } from '../routes';
import type { ReceiptDetail } from '../types';

/** `canReturn`: o utilizador pode registar devoluções a fornecedor (UC-T10). */
export function ReceiptActions({ detail, canReturn = false }: { detail: ReceiptDetail; canReturn?: boolean }) {
  const router = useRouter();
  const id = detail.receipt.id;
  const has = (a: ReceiptDetail['actions'][number]) => detail.actions.includes(a);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [reasonFor, setReasonFor] = useState<'cancel' | 'void' | null>(null);
  const [reason, setReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [keepRemainderOpen, setKeepRemainderOpen] = useState(false);
  const remaining = detail.receipt.lines.some((l) => l.expectedQty !== null && l.quantity < l.expectedQty);

  const run = (command: 'confirm' | 'approve' | 'cancel' | 'void', options: { reason?: string; keepRemainderOpen?: boolean } = {}) =>
    startTransition(async () => {
      const outcome = await runReceiptCommand(id, command, options);
      setResult(outcome);
      if (outcome.ok) {
        setReasonFor(null);
        setConfirmOpen(false);
        setReason('');
        router.refresh();
      }
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {has('RECEIVE') && (
          <Link href={`${RECEIPT_ROUTES.edit(id)}?receber=1`} className={buttonVariants()}>
            <PackageCheck aria-hidden /> Registar chegada
          </Link>
        )}
        {has('EDIT') && (
          <Link href={RECEIPT_ROUTES.edit(id)} className={buttonVariants({ variant: 'secondary' })}>
            <Pencil aria-hidden /> Editar
          </Link>
        )}
        {has('CONFIRM') && (
          <Button onClick={() => setConfirmOpen(true)} disabled={pending}>
            <CheckCircle2 aria-hidden /> Confirmar receção
          </Button>
        )}
        {has('APPROVE') && (
          <Button onClick={() => run('approve')} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />} Aprovar e confirmar
          </Button>
        )}
        {has('CANCEL') && (
          <Button variant="secondary" onClick={() => setReasonFor('cancel')} disabled={pending}>
            <Ban aria-hidden /> Cancelar
          </Button>
        )}
        {canReturn && detail.receipt.status === 'CONFIRMED' && (
          <Link href={`/devolucoes/nova?rececao=${id}`} className={buttonVariants({ variant: 'secondary' })}>
            <Undo2 aria-hidden /> Devolver ao Fornecedor
          </Link>
        )}
        {has('VOID') && (
          <Button variant="danger" onClick={() => setReasonFor('void')} disabled={pending}>
            <Undo2 aria-hidden /> Anular (estorno)
          </Button>
        )}
      </div>
      {result && !confirmOpen && !reasonFor && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirmar receção"
        description="O stock conforme entra no ponto de stock. Para corrigir depois será necessária a anulação pelo Administrador da UN."
      >
        <div className="space-y-4">
          {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
          {detail.requiresApproval && <Alert tone="info">Há variações de custo acima do limite: a receção ficará a aguardar aprovação do Gestor de Stock.</Alert>}
          {remaining && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={keepRemainderOpen} onChange={(e) => setKeepRemainderOpen(e.target.checked)} />
              Manter o saldo por receber numa nova receção prevista
            </label>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Voltar
            </Button>
            <Button onClick={() => run('confirm', { keepRemainderOpen })} disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden />} Confirmar
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={reasonFor !== null}
        onClose={() => setReasonFor(null)}
        title={reasonFor === 'void' ? 'Anular receção confirmada' : 'Cancelar receção'}
        description={reasonFor === 'void' ? 'São criados movimentos de estorno que retiram do stock as quantidades recebidas.' : 'A receção deixa de poder ser confirmada.'}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (reasonFor) run(reasonFor, { reason });
          }}
        >
          {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
          <Field label="Motivo" htmlFor="receipt-reason" required>
            <Textarea id="receipt-reason" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={500} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReasonFor(null)}>
              Voltar
            </Button>
            <Button type="submit" variant="danger" disabled={pending || reason.trim().length < 3}>
              {pending && <Loader2 className="animate-spin" aria-hidden />} {reasonFor === 'void' ? 'Anular' : 'Cancelar receção'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
