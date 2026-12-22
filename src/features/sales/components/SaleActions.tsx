'use client';

import { FileCheck2, Loader2, Printer, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { cancelSale, setFiscalDocument, type CommandResult } from '../actions/sale-actions';
import { SALE_ROUTES } from '../routes';
import type { SaleDetail } from '../types';

/** Ações do detalhe da venda: imprimir, número da fatura, anular. */
export function SaleActions({ detail }: { detail: SaleDetail }) {
  const router = useRouter();
  const s = detail.sale;
  const [result, setResult] = useState<CommandResult | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [fiscalOpen, setFiscalOpen] = useState(false);

  const done = (outcome: CommandResult) => {
    setCancelOpen(false);
    setFiscalOpen(false);
    setResult(outcome);
    router.refresh();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <a href={SALE_ROUTES.print(s.id)} target="_blank" rel="noopener" className={buttonVariants({ variant: 'secondary' })}>
          <Printer aria-hidden /> Imprimir
        </a>
        {detail.actions.includes('SET_FISCAL_DOCUMENT') && (
          <Button variant="secondary" onClick={() => setFiscalOpen(true)}>
            <FileCheck2 aria-hidden /> {s.fiscalDocumentNumber ? 'Alterar nº da fatura' : 'Indicar nº da fatura'}
          </Button>
        )}
        {detail.actions.includes('CANCEL') && (
          <Button variant="danger" onClick={() => setCancelOpen(true)}>
            <X aria-hidden /> Anular venda
          </Button>
        )}
      </div>
      {result && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}
      {cancelOpen && <CancelDialog saleId={s.id} number={s.number} onClose={() => setCancelOpen(false)} onDone={done} />}
      {fiscalOpen && <FiscalDialog saleId={s.id} current={s.fiscalDocumentNumber ?? ''} onClose={() => setFiscalOpen(false)} onDone={done} />}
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
      title={`Anular a venda ${number}`}
      description="Os produtos voltam ao stock do ponto de venda. A venda fica anulada e não pode ser reaberta. Se já emitiu a fatura no programa certificado, anule-a também lá."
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
        <Field label="Motivo" htmlFor="reason" required hint="Mínimo 3 caracteres; fica no histórico">
          <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={500} autoFocus />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button type="submit" variant="danger" disabled={pending || reason.trim().length < 3}>
            {pending && <Loader2 className="animate-spin" aria-hidden />} Anular venda
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function FiscalDialog({ saleId, current, onClose, onDone }: { saleId: string; current: string; onClose: () => void; onDone: (r: CommandResult) => void }) {
  const [value, setValue] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open onClose={onClose} title="Número da fatura" description="Número da fatura emitida no programa de faturação certificado, para ligar as duas.">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const outcome = await setFiscalDocument(saleId, value);
            if (outcome.ok) onDone(outcome);
            else setError(outcome.error);
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Nº da fatura" htmlFor="fiscal" hint="Ex.: FT 2026/123. Deixe vazio para remover.">
          <Input id="fiscal" value={value} onChange={(e) => setValue(e.target.value)} maxLength={60} autoFocus />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden />} Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
