'use client';

import { Ban, Check, Download, FileText, Loader2, Pencil, Play, Printer, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import { formatMoney } from '@/lib/utils';
import { runInventoryCommand, runInventoryReasonCommand, type InventoryCommandResult } from '../actions/inventory-actions';
import { INVENTORY_ROUTES } from '../routes';
import type { InventoryDetail } from '../types';

type Pending = 'start' | 'cancel' | 'approve' | 'return' | null;

/** Ações do cabeçalho do inventário (iniciar, editar, cancelar, aprovar/devolver, documentos). */
export function InventoryActions({ detail }: { detail: InventoryDetail }) {
  const router = useRouter();
  const inv = detail.inventory;
  const id = inv.id;
  const has = (a: InventoryDetail['actions'][number]) => detail.actions.includes(a);
  const [open, setOpen] = useState<Pending>(null);
  const [text, setText] = useState('');
  const [result, setResult] = useState<InventoryCommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const showDifferences = detail.systemVisible && ['REVIEW', 'PENDING_APPROVAL', 'REGULARIZED'].includes(inv.status);
  // A2 — botões de aprovação visíveis a aprovadores e gestores (desativados com o motivo, se aplicável).
  const pendingApproval = inv.status === 'PENDING_APPROVAL' && (has('APPROVE') || (!!detail.approvalBlockedReason && has('CANCEL')));

  const run = (command: Exclude<Pending, null>) =>
    startTransition(async () => {
      const outcome =
        command === 'cancel' || command === 'return' ? await runInventoryReasonCommand(id, command, text) : await runInventoryCommand(id, command);
      setResult(outcome);
      if (outcome.ok) {
        setOpen(null);
        setText('');
        router.refresh();
      }
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {inv.status !== 'CANCELLED' && (
          <Link href={INVENTORY_ROUTES.sheet(id)} className={buttonVariants({ variant: 'secondary' })}>
            <Printer aria-hidden /> Folha de contagem
          </Link>
        )}
        {showDifferences && (
          <>
            <Link href={INVENTORY_ROUTES.differences(id)} className={buttonVariants({ variant: 'secondary' })}>
              <FileText aria-hidden /> Relatório de diferenças
            </Link>
            <a href={INVENTORY_ROUTES.exportCsv(id)} className={buttonVariants({ variant: 'secondary' })}>
              <Download aria-hidden /> CSV
            </a>
          </>
        )}
        {has('EDIT') && (
          <Link href={INVENTORY_ROUTES.edit(id)} className={buttonVariants({ variant: 'secondary' })}>
            <Pencil aria-hidden /> Editar
          </Link>
        )}
        {has('CANCEL') && (
          <Button variant="secondary" onClick={() => setOpen('cancel')} disabled={pending}>
            <Ban aria-hidden /> Cancelar
          </Button>
        )}
        {pendingApproval && (
          <>
            <Button variant="secondary" onClick={() => setOpen('return')} disabled={pending || !has('RETURN')} title={detail.approvalBlockedReason ?? undefined}>
              <Undo2 aria-hidden /> Devolver
            </Button>
            <Button onClick={() => setOpen('approve')} disabled={pending || !has('APPROVE')} title={detail.approvalBlockedReason ?? undefined}>
              <Check aria-hidden /> Aprovar regularização
            </Button>
          </>
        )}
        {has('START') && (
          <Button onClick={() => setOpen('start')} disabled={pending}>
            <Play aria-hidden /> Iniciar Contagem
          </Button>
        )}
      </div>
      {pendingApproval && detail.approvalBlockedReason && (
        <p className="max-w-xl text-sm text-muted">
          <span className="font-medium text-foreground">Não pode aprovar:</span> {detail.approvalBlockedReason}
        </p>
      )}
      {result && !open && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}

      <Dialog
        open={open === 'start'}
        onClose={() => setOpen(null)}
        title="Iniciar contagem"
        description="As quantidades do sistema ficam fixadas (snapshot) neste momento e o inventário passa a Em Contagem."
      >
        <div className="space-y-4">
          {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>{detail.totals.lines} linha(s) a contar.</li>
            <li>{inv.blindCount ? 'Contagem às cegas: os contadores não veem a quantidade do sistema.' : 'Os contadores veem a quantidade do sistema.'}</li>
            <li>
              {inv.blockMovements
                ? 'Os movimentos (expedições, receções, ajustes) destes produtos ficam bloqueados até à regularização ou cancelamento.'
                : 'Os movimentos não são bloqueados: as diferenças são aplicadas ao stock atual na regularização.'}
            </li>
          </ul>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(null)}>
              Voltar
            </Button>
            <Button onClick={() => run('start')} disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden />} Iniciar Contagem
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={open === 'approve'}
        onClose={() => setOpen(null)}
        title="Aprovar regularização"
        description="São criados os movimentos de Ajuste de Inventário e o inventário fica Regularizado."
      >
        <div className="space-y-4">
          {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
          {detail.totals.reconciliation && (
            <p className="text-sm">
              Total das diferenças: <span className="font-semibold tabular-nums">{formatMoney(detail.totals.reconciliation.absValue, detail.point.currency, 2)}</span> (limite da UN{' '}
              {formatMoney(detail.point.approvalLimit, detail.point.currency)}).
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(null)}>
              Voltar
            </Button>
            <Button onClick={() => run('approve')} disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden />} Aprovar
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={open === 'cancel' || open === 'return'}
        onClose={() => setOpen(null)}
        title={open === 'return' ? 'Devolver para revisão' : 'Cancelar inventário'}
        description={
          open === 'return'
            ? 'O inventário volta a Em Revisão com o seu comentário para o Gestor de Stock.'
            : 'Nenhum movimento é gerado e o stock fica desbloqueado. Esta ação não pode ser desfeita.'
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (open === 'cancel' || open === 'return') run(open);
          }}
        >
          {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
          <Field label={open === 'return' ? 'Comentário' : 'Motivo'} htmlFor="inv-reason" required>
            <Textarea id="inv-reason" value={text} onChange={(e) => setText(e.target.value)} required minLength={3} maxLength={500} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(null)}>
              Voltar
            </Button>
            <Button type="submit" variant={open === 'cancel' ? 'danger' : 'primary'} disabled={pending || text.trim().length < 3}>
              {pending && <Loader2 className="animate-spin" aria-hidden />} {open === 'return' ? 'Devolver' : 'Cancelar inventário'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
