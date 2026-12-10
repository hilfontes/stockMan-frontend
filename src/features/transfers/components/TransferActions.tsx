'use client';

import { Check, Copy, FileText, Loader2, MoreHorizontal, PackageCheck, Pencil, Send, Trash2, Truck, Undo2, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { DropdownMenu, MenuItem } from '@/components/ui/dropdown-menu';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatQuantity } from '@/lib/utils';
import {
  approveTransfer,
  runTransferCommand,
  runTransferReasonCommand,
  type CommandResult,
} from '../actions/transfer-actions';
import { ACTION_LABEL } from '../labels';
import { TRANSFER_ROUTES } from '../routes';
import type { TransferAction, TransferDetail } from '../types';

type ReasonCommand = 'reject' | 'decline' | 'cancel' | 'refuse';

const REASON_DIALOG: Record<ReasonCommand, { title: string; description: string; confirm: string }> = {
  reject: { title: 'Rejeitar remessa', description: 'O criador será informado do motivo. A remessa não poderá ser reaberta (pode duplicá-la).', confirm: 'Rejeitar' },
  decline: { title: 'Recusar pedido do destino', description: 'A remessa fica rejeitada e a reserva de stock na origem é libertada.', confirm: 'Recusar pedido' },
  cancel: { title: 'Cancelar remessa', description: 'Se houver stock reservado, a reserva é libertada.', confirm: 'Cancelar remessa' },
  refuse: {
    title: 'Recusar receção',
    description: 'Toda a mercadoria regressa à origem: esta remessa é fechada e é criada uma remessa de devolução já em trânsito.',
    confirm: 'Recusar receção',
  },
};

const REASON_ACTION: Partial<Record<TransferAction, ReasonCommand>> = { REJECT: 'reject', DECLINE: 'decline', CANCEL: 'cancel', REFUSE: 'refuse' };

/** UC-T10 — remessas recebidas de onde se pode devolver à origem. */
const RETURNABLE_STATUSES = ['RECEIVED', 'RECEIVED_WITH_DISCREPANCIES', 'CLOSED'];

/**
 * Barra de ações do detalhe — só mostra o que a API permite a este utilizador.
 * `canReturnToOrigin`: gestor com acesso ao ponto de destino (UC-T10 Retorno ao Ponto de Origem).
 */
export function TransferActions({ transfer, canReturnToOrigin = false }: { transfer: TransferDetail; canReturnToOrigin?: boolean }) {
  const router = useRouter();
  const id = transfer.header.id;
  const actions = transfer.actions;
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [reasonFor, setReasonFor] = useState<ReasonCommand | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const has = (a: TransferAction) => actions.includes(a);

  const run = (command: 'submit' | 'withdraw' | 'accept' | 'duplicate' | 'delete') =>
    startTransition(async () => {
      const outcome = await runTransferCommand(id, command);
      setResult(outcome);
      if (!outcome.ok) return;
      if (command === 'delete') router.push(TRANSFER_ROUTES.list);
      else if (command === 'duplicate' && outcome.id) router.push(TRANSFER_ROUTES.edit(outcome.id));
      else router.refresh();
    });

  const primary = transfer.primaryAction;
  const btn = (action: TransferAction) => (primary === action ? 'primary' : 'secondary');

  const secondary: { action: TransferAction; icon: typeof Copy; onSelect: () => void; danger?: boolean }[] = [];
  if (has('DUPLICATE')) secondary.push({ action: 'DUPLICATE', icon: Copy, onSelect: () => run('duplicate') });
  if (has('WITHDRAW')) secondary.push({ action: 'WITHDRAW', icon: Undo2, onSelect: () => run('withdraw') });
  for (const a of ['CANCEL', 'REFUSE'] as const) {
    const command = REASON_ACTION[a];
    if (has(a) && command) secondary.push({ action: a, icon: X, onSelect: () => setReasonFor(command), danger: true });
  }
  if (has('DELETE')) secondary.push({ action: 'DELETE', icon: Trash2, onSelect: () => setConfirmDelete(true), danger: true });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {has('EDIT') && (
          <Link href={TRANSFER_ROUTES.edit(id)} className={buttonVariants({ variant: btn('EDIT') })}>
            <Pencil aria-hidden /> Editar
          </Link>
        )}
        {has('SUBMIT') && (
          <Button variant={btn('SUBMIT')} onClick={() => run('submit')} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />} Submeter
          </Button>
        )}
        {has('REJECT') && (
          <Button variant="secondary" onClick={() => setReasonFor('reject')} disabled={pending}>
            <X aria-hidden /> Rejeitar
          </Button>
        )}
        {has('APPROVE') && (
          <Button variant={btn('APPROVE')} onClick={() => setApproveOpen(true)} disabled={pending}>
            <Check aria-hidden /> Aprovar
          </Button>
        )}
        {has('DECLINE') && (
          <Button variant="secondary" onClick={() => setReasonFor('decline')} disabled={pending}>
            <X aria-hidden /> Recusar pedido
          </Button>
        )}
        {has('ACCEPT') && (
          <Button variant={btn('ACCEPT')} onClick={() => run('accept')} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />} Aceitar remessa
          </Button>
        )}
        {has('SHIP') && (
          <Link href={TRANSFER_ROUTES.ship(id)} className={buttonVariants({ variant: btn('SHIP') })}>
            <Truck aria-hidden /> Expedir
          </Link>
        )}
        {has('RECEIVE') && (
          <Link href={TRANSFER_ROUTES.receive(id)} className={buttonVariants({ variant: btn('RECEIVE') })}>
            <PackageCheck aria-hidden /> {transfer.header.receivingDraft ? 'Continuar conferência' : 'Receber'}
          </Link>
        )}
        {has('PRINT_GUIDE') && (
          <Link href={TRANSFER_ROUTES.guide(id)} className={buttonVariants({ variant: 'secondary' })} target="_blank">
            <FileText aria-hidden /> Guia de Remessa
          </Link>
        )}
        {canReturnToOrigin && transfer.header.type !== 'RETURN' && RETURNABLE_STATUSES.includes(transfer.header.status) && (
          <Link href={`${TRANSFER_ROUTES.detail(id)}/devolver`} className={buttonVariants({ variant: 'secondary' })}>
            <Undo2 aria-hidden /> Devolver à Origem
          </Link>
        )}
        {secondary.length > 0 && (
          <DropdownMenu
            trigger={({ open, toggle, id: menuId }) => (
              <Button variant="secondary" size="icon" aria-label="Mais ações" aria-expanded={open} aria-controls={menuId} onClick={toggle}>
                <MoreHorizontal aria-hidden />
              </Button>
            )}
          >
            {(close) =>
              secondary.map((item) => (
                <MenuItem
                  key={item.action}
                  className={cn(item.danger && 'text-status-out [&_svg]:text-status-out')}
                  onClick={() => {
                    close();
                    item.onSelect();
                  }}
                >
                  <item.icon aria-hidden /> {ACTION_LABEL[item.action]}
                </MenuItem>
              ))
            }
          </DropdownMenu>
        )}
      </div>
      {result && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}

      {reasonFor && (
        <ReasonDialog
          command={reasonFor}
          onClose={() => setReasonFor(null)}
          onDone={(outcome) => {
            setReasonFor(null);
            setResult(outcome);
            if (reasonFor === 'refuse' && outcome.ok && outcome.id) router.push(`${TRANSFER_ROUTES.detail(outcome.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
            else router.refresh();
          }}
          transferId={id}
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

      {approveOpen && (
        <ApproveDialog
          transfer={transfer}
          onClose={() => setApproveOpen(false)}
          onDone={(outcome) => {
            setApproveOpen(false);
            setResult(outcome);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function ReasonDialog({
  command,
  transferId,
  onClose,
  onDone,
}: {
  command: ReasonCommand;
  transferId: string;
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
            const outcome = await runTransferReasonCommand(transferId, command, reason);
            if (outcome.ok) onDone(outcome);
            else setError(outcome.error);
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Motivo" htmlFor="reason" required hint="Mínimo 3 caracteres; fica no histórico da remessa">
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

/** UC-T03 — aprovação com ajuste de quantidades (0 exclui a linha). */
function ApproveDialog({ transfer, onClose, onDone }: { transfer: TransferDetail; onClose: () => void; onDone: (result: CommandResult) => void }) {
  const [qty, setQty] = useState<Record<string, string>>(() =>
    Object.fromEntries(transfer.lines.map((l) => [l.id, String(l.approvedQty ?? Math.min(l.requestedQty, l.originStock?.available ?? l.requestedQty))])),
  );
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [comment, setComment] = useState('');
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const awaitingDestination = transfer.header.status === 'AWAITING_DESTINATION';

  const submit = () =>
    startTransition(async () => {
      const outcome = await approveTransfer(transfer.header.id, {
        lines: transfer.lines.map((l) => ({
          lineId: l.id,
          approvedQty: Number((qty[l.id] ?? '0').replace(',', '.')) || 0,
          note: notes[l.id]?.trim() || undefined,
        })),
        comment: comment.trim() || undefined,
      });
      if (outcome.ok) onDone(outcome);
      else setResult(outcome);
    });

  return (
    <Dialog
      open
      onClose={onClose}
      title="Aprovar remessa"
      description="Pode reduzir as quantidades (0 exclui a linha). Ao aprovar, o stock fica reservado na origem."
      className="w-[min(100%-2rem,60rem)]"
    >
      <div className="space-y-4">
        {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
        {transfer.interUnit && !awaitingDestination && (
          <Alert tone="info">Remessa entre Unidades de Negócio: depois da aprovação, o destino tem de aceitar antes da expedição.</Alert>
        )}
        <Table>
          <THead>
            <tr>
              <TH>Produto</TH>
              <TH className="text-right">Pedida</TH>
              <TH className="text-right">Disponível</TH>
              <TH>Aprovar</TH>
              <TH>Nota</TH>
            </tr>
          </THead>
          <TBody>
            {transfer.lines.map((l) => {
              const value = Number((qty[l.id] ?? '0').replace(',', '.')) || 0;
              const available = l.originStock?.available ?? null;
              const short = available !== null && value > available + 1e-9;
              const shortfall = result && !result.ok ? result.shortfalls?.find((s) => s.productId === l.productId) : undefined;
              return (
                <TR key={l.id} className="align-top">
                  <TD>
                    <p className="font-medium">{l.product.name}</p>
                    <p className="font-mono text-xs text-muted">{l.product.sku}</p>
                    {(short || shortfall) && <p className="mt-1 text-xs text-status-out">Excede o disponível na origem</p>}
                    {value < l.requestedQty && value > 0 && <p className="mt-1 text-xs text-status-low">Aprovação parcial</p>}
                    {value === 0 && <p className="mt-1 text-xs text-muted">Linha excluída</p>}
                  </TD>
                  <TD className="text-right tabular-nums">
                    {formatQuantity(l.requestedQty)} {l.product.unitCode}
                  </TD>
                  <TD className={cn('text-right tabular-nums', short && 'text-status-out')}>{available === null ? '—' : formatQuantity(available)}</TD>
                  <TD>
                    <label htmlFor={`ap-${l.id}`} className="sr-only">
                      Quantidade aprovada de {l.product.name}
                    </label>
                    <Input
                      id={`ap-${l.id}`}
                      type="number"
                      min={0}
                      max={l.requestedQty}
                      step="any"
                      className="w-24 text-right"
                      value={qty[l.id] ?? ''}
                      disabled={awaitingDestination}
                      aria-invalid={short}
                      onChange={(e) => setQty((c) => ({ ...c, [l.id]: e.target.value }))}
                    />
                  </TD>
                  <TD>
                    <label htmlFor={`apn-${l.id}`} className="sr-only">
                      Nota de aprovação de {l.product.name}
                    </label>
                    <Input
                      id={`apn-${l.id}`}
                      className="min-w-40"
                      maxLength={250}
                      value={notes[l.id] ?? ''}
                      disabled={awaitingDestination}
                      placeholder={value < l.requestedQty ? 'Motivo da redução' : ''}
                      onChange={(e) => setNotes((c) => ({ ...c, [l.id]: e.target.value }))}
                    />
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
        <Field label="Comentário" htmlFor="approve-comment">
          <Textarea id="approve-comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button onClick={submit} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />} Aprovar
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
