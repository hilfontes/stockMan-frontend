'use client';

import { Check, Loader2, MoreHorizontal, Pencil, Send, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { DropdownMenu, MenuItem } from '@/components/ui/dropdown-menu';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import { formatMoney, formatQuantity } from '@/lib/utils';
import { runAdjustmentCommand, runAdjustmentReasonCommand, type CommandResult } from '../actions/adjustment-actions';
import { ADJUSTMENT_ROUTES } from '../routes';
import type { AdjustmentDetail } from '../types';

type ReasonCommand = 'reject' | 'cancel';

const REASON_DIALOG: Record<ReasonCommand, { title: string; description: string; confirm: string }> = {
  reject: { title: 'Rejeitar ajuste', description: 'Nenhum movimento de stock é gerado. O motivo fica registado no histórico.', confirm: 'Rejeitar' },
  cancel: { title: 'Cancelar ajuste', description: 'O ajuste fica cancelado e não altera o stock.', confirm: 'Cancelar ajuste' },
};

/** Barra de ações do detalhe — só mostra o que a API permite a este utilizador (UC-S09 5–7, A1). */
export function AdjustmentActions({ detail, currency, currentUserId }: { detail: AdjustmentDetail; currency: string; currentUserId: string }) {
  const router = useRouter();
  const a = detail.adjustment;
  const has = (action: AdjustmentDetail['actions'][number]) => detail.actions.includes(action);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [reasonFor, setReasonFor] = useState<ReasonCommand | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  // O criador vê os botões desativados, com a explicação (criador ≠ aprovador).
  const creatorBlocked = a.status === 'SUBMITTED' && a.createdById === currentUserId && !!detail.approvalBlockedReason;

  const run = (command: 'submit' | 'approve' | 'delete', after?: () => void) =>
    startTransition(async () => {
      const outcome = await runAdjustmentCommand(a.id, command);
      setResult(outcome);
      after?.();
      if (!outcome.ok) return;
      if (command === 'delete') router.push(ADJUSTMENT_ROUTES.list);
      else router.refresh();
    });

  const productName = (productId: string) => a.lines.find((l) => l.productId === productId)?.product.name ?? 'Produto';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {has('EDIT') && (
          <Link href={ADJUSTMENT_ROUTES.edit(a.id)} className={buttonVariants({ variant: 'secondary' })}>
            <Pencil aria-hidden /> Editar
          </Link>
        )}
        {has('SUBMIT') && (
          <Button onClick={() => run('submit')} disabled={pending || detail.shortfalls.length > 0}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />} Submeter
          </Button>
        )}
        {(has('REJECT') || creatorBlocked) && (
          <Button variant="secondary" onClick={() => setReasonFor('reject')} disabled={pending || creatorBlocked} title={creatorBlocked ? (detail.approvalBlockedReason ?? undefined) : undefined}>
            <X aria-hidden /> Rejeitar
          </Button>
        )}
        {(has('APPROVE') || creatorBlocked) && (
          <Button onClick={() => setApproveOpen(true)} disabled={pending || creatorBlocked} title={creatorBlocked ? (detail.approvalBlockedReason ?? undefined) : undefined}>
            <Check aria-hidden /> Aprovar
          </Button>
        )}
        {(has('CANCEL') || has('DELETE')) && (
          <DropdownMenu
            trigger={({ open, toggle, id: menuId }) => (
              <Button variant="secondary" size="icon" aria-label="Mais ações" aria-expanded={open} aria-controls={menuId} onClick={toggle}>
                <MoreHorizontal aria-hidden />
              </Button>
            )}
          >
            {(close) => (
              <>
                {has('CANCEL') && (
                  <MenuItem
                    className="text-status-out [&_svg]:text-status-out"
                    onClick={() => {
                      close();
                      setReasonFor('cancel');
                    }}
                  >
                    <X aria-hidden /> Cancelar
                  </MenuItem>
                )}
                {has('DELETE') && (
                  <MenuItem
                    className="text-status-out [&_svg]:text-status-out"
                    onClick={() => {
                      close();
                      setConfirmDelete(true);
                    }}
                  >
                    <Trash2 aria-hidden /> Eliminar rascunho
                  </MenuItem>
                )}
              </>
            )}
          </DropdownMenu>
        )}
      </div>
      {creatorBlocked && <p className="text-right text-xs text-muted">{detail.approvalBlockedReason}</p>}
      {result && (
        <Alert tone={result.ok ? 'success' : 'error'}>
          {result.ok ? result.message : result.error}
          {!result.ok && result.shortfalls && result.shortfalls.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {result.shortfalls.map((s) => (
                <li key={`${s.productId}-${s.lotNumber ?? ''}`}>
                  {productName(s.productId)}
                  {s.lotNumber ? ` (lote ${s.lotNumber})` : ''}: pedido {formatQuantity(s.requested)}, disponível {formatQuantity(s.available)}
                </li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      {reasonFor && (
        <ReasonDialog
          command={reasonFor}
          adjustmentId={a.id}
          onClose={() => setReasonFor(null)}
          onDone={(outcome) => {
            setReasonFor(null);
            setResult(outcome);
            router.refresh();
          }}
        />
      )}

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Eliminar rascunho" description="O rascunho será eliminado definitivamente.">
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
            Manter
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() => {
              setConfirmDelete(false);
              run('delete');
            }}
          >
            <Trash2 aria-hidden /> Eliminar
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        title="Aprovar ajuste"
        description="Ao aprovar, os movimentos de stock são gerados de imediato. O disponível é verificado de novo no momento da aprovação."
      >
        <div className="space-y-4">
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted">Linhas</dt>
              <dd className="font-medium tabular-nums">{detail.totals.lines}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Quantidade</dt>
              <dd className="font-medium tabular-nums">{formatQuantity(detail.totals.quantity)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Valor</dt>
              <dd className="font-medium tabular-nums">{formatMoney(detail.totals.value, currency, 2)}</dd>
            </div>
          </dl>
          {detail.shortfalls.length > 0 && (
            <Alert tone="error">O stock mudou desde a submissão: {detail.shortfalls.length} linha(s) já não têm quantidade disponível. A aprovação será recusada.</Alert>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setApproveOpen(false)}>
              Voltar
            </Button>
            <Button disabled={pending} onClick={() => run('approve', () => setApproveOpen(false))}>
              {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />} Aprovar e aplicar
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function ReasonDialog({
  command,
  adjustmentId,
  onClose,
  onDone,
}: {
  command: ReasonCommand;
  adjustmentId: string;
  onClose: () => void;
  onDone: (result: CommandResult) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const config = REASON_DIALOG[command];

  return (
    <Dialog open onClose={onClose} title={config.title} description={config.description}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const outcome = await runAdjustmentReasonCommand(adjustmentId, command, reason);
            if (outcome.ok) onDone(outcome);
            else setError(outcome.error);
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Motivo" htmlFor="reason" required hint="Mínimo 3 caracteres; fica no histórico do ajuste">
          <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={500} autoFocus />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button type="submit" variant="danger" disabled={pending || reason.trim().length < 3}>
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            {config.confirm}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
