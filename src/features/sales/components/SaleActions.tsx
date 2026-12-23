'use client';

import { Loader2, Printer, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import { cancelSale, type CommandResult } from '../actions/sale-actions';
import { SALE_ROUTES } from '../routes';
import type { SaleDetail } from '../types';

/** Ações da fatura: imprimir e anular. */
export function SaleActions({ detail }: { detail: SaleDetail }) {
  const router = useRouter();
  const s = detail.sale;
  const [result, setResult] = useState<CommandResult | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  const done = (outcome: CommandResult) => {
    setCancelOpen(false);
    setResult(outcome);
    router.refresh();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <a href={SALE_ROUTES.print(s.id)} target="_blank" rel="noopener" className={buttonVariants({ variant: 'secondary' })}>
          <Printer aria-hidden /> Imprimir fatura
        </a>
        {detail.actions.includes('CANCEL') && (
          <Button variant="danger" onClick={() => setCancelOpen(true)}>
            <X aria-hidden /> Anular fatura
          </Button>
        )}
      </div>
      {result && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}
      {cancelOpen && <CancelDialog saleId={s.id} number={s.number} onClose={() => setCancelOpen(false)} onDone={done} />}
    </div>
  );
}

function CancelDialog({ saleId, number, onClose, onDone }: { saleId: string; number: string; onClose: () => void; onDone: (r: CommandResult) => void }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Anular a fatura ${number}`}
      description="Os produtos voltam ao stock do ponto de venda. A fatura fica anulada, mantém o número e não pode ser reaberta."
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const outcome = await cancelSale(saleId, reason);
            if (outcome.ok) onDone(outcome);
            else setError(outcome.error);
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Motivo" htmlFor="reason" required hint="Mínimo 3 caracteres; fica no histórico e na fatura impressa">
          <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={500} autoFocus />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button type="submit" variant="danger" disabled={pending || reason.trim().length < 3}>
            {pending && <Loader2 className="animate-spin" aria-hidden />} Anular fatura
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
