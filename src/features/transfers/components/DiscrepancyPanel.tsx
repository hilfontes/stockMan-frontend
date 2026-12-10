'use client';

import { Gavel, Loader2, MessageSquareWarning } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Select, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatDate, formatDateTime, formatMoney, formatQuantity } from '@/lib/utils';
import { disputeDiscrepancy, resolveDiscrepancy, type CommandResult } from '../actions/transfer-actions';
import { DISCREPANCY_LABEL, DISCREPANCY_STATUS_LABEL, DISCREPANCY_TONE, RESOLUTION_LABEL, RESPONSIBLE_LABEL } from '../labels';
import { TRANSFER_ROUTES } from '../routes';
import type { DiscrepancyResolution, Responsible, TransferDiscrepancy } from '../types';

interface DiscrepancyPanelProps {
  transferId: string;
  discrepancies: TransferDiscrepancy[];
  currency: string;
}

/** UC-T06 — divergências da receção e respetivo tratamento. */
export function DiscrepancyPanel({ transferId, discrepancies, currency }: DiscrepancyPanelProps) {
  const router = useRouter();
  const [resolving, setResolving] = useState<TransferDiscrepancy | null>(null);
  const [disputing, setDisputing] = useState<TransferDiscrepancy | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const open = discrepancies.filter((d) => d.status !== 'RESOLVED').length;

  const done = (outcome: CommandResult) => {
    setResolving(null);
    setDisputing(null);
    if (outcome.ok) setMessage(outcome.message ?? null);
    router.refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Divergências</CardTitle>
        {open > 0 ? <Badge tone="low">{open} por tratar</Badge> : <Badge tone="ok">Todas tratadas</Badge>}
      </CardHeader>
      <CardContent className="space-y-3 px-0 pb-0">
        {message && (
          <div className="px-5">
            <Alert tone="success">{message}</Alert>
          </div>
        )}
        <Table>
          <THead>
            <tr>
              <TH>Produto</TH>
              <TH>Tipo</TH>
              <TH className="text-right">Quantidade</TH>
              <TH className="text-right">Valor</TH>
              <TH>Estado</TH>
              <TH>Decisão</TH>
              <TH className="text-right">Ação</TH>
            </tr>
          </THead>
          <TBody>
            {discrepancies.map((d) => (
              <TR key={d.id} className="align-top">
                <TD>
                  <p className="font-medium">{d.product.name}</p>
                  <p className="font-mono text-xs text-muted">
                    {d.product.sku}
                    {d.lotNumber && ` · Lote ${d.lotNumber}${d.expiryDate ? ` (${formatDate(d.expiryDate)})` : ''}`}
                  </p>
                </TD>
                <TD>
                  <Badge tone={DISCREPANCY_TONE[d.type]}>{DISCREPANCY_LABEL[d.type]}</Badge>
                </TD>
                <TD className="text-right tabular-nums">{formatQuantity(d.quantity)}</TD>
                <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(d.quantity * d.unitCost, currency)}</TD>
                <TD>
                  <Badge tone={d.status === 'RESOLVED' ? 'ok' : d.status === 'DISPUTED' ? 'out' : 'watch'} dot>
                    {DISCREPANCY_STATUS_LABEL[d.status]}
                  </Badge>
                  {d.disputeReason && <p className="mt-1 max-w-56 text-xs text-muted">Contestação: {d.disputeReason}</p>}
                </TD>
                <TD className="max-w-72 text-sm">
                  {d.resolution ? (
                    <>
                      <p>{RESOLUTION_LABEL[d.resolution]}</p>
                      {d.responsible && <p className="text-xs text-muted">Responsável: {RESPONSIBLE_LABEL[d.responsible]}</p>}
                      {d.comment && <p className="text-xs text-muted">“{d.comment}”</p>}
                      {d.resolvedBy && (
                        <p className="text-xs text-muted">
                          {d.resolvedBy.name} · {formatDateTime(d.resolvedAt)}
                        </p>
                      )}
                      {d.followUpTransfer && (
                        <Link href={TRANSFER_ROUTES.detail(d.followUpTransfer.id)} className="text-xs text-link hover:underline">
                          Remessa {d.followUpTransfer.number ?? 'criada'}
                        </Link>
                      )}
                    </>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </TD>
                <TD className="text-right whitespace-nowrap">
                  <div className="flex justify-end gap-1">
                    {d.canDispute && (
                      <Button variant="ghost" size="sm" onClick={() => setDisputing(d)}>
                        <MessageSquareWarning aria-hidden /> Contestar
                      </Button>
                    )}
                    {d.canResolve && (
                      <Button size="sm" onClick={() => setResolving(d)}>
                        <Gavel aria-hidden /> {d.status === 'DISPUTED' ? 'Arbitrar' : 'Tratar'}
                      </Button>
                    )}
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </CardContent>
      {resolving && <ResolveDialog transferId={transferId} discrepancy={resolving} onClose={() => setResolving(null)} onDone={done} />}
      {disputing && <DisputeDialog transferId={transferId} discrepancy={disputing} onClose={() => setDisputing(null)} onDone={done} />}
    </Card>
  );
}

function ResolveDialog({
  transferId,
  discrepancy: d,
  onClose,
  onDone,
}: {
  transferId: string;
  discrepancy: TransferDiscrepancy;
  onClose: () => void;
  onDone: (result: CommandResult) => void;
}) {
  const [resolution, setResolution] = useState<DiscrepancyResolution | ''>('');
  const [responsible, setResponsible] = useState<Responsible | ''>('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const needsResponsible = resolution === 'TRANSIT_LOSS';

  return (
    <Dialog
      open
      onClose={onClose}
      title={`${d.status === 'DISPUTED' ? 'Arbitrar' : 'Tratar'} ${DISCREPANCY_LABEL[d.type].toLowerCase()}`}
      description={`${d.product.name} · ${formatQuantity(d.quantity)} un.`}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!resolution) return;
          startTransition(async () => {
            const outcome = await resolveDiscrepancy(transferId, {
              discrepancyId: d.id,
              resolution,
              comment,
              responsible: needsResponsible && responsible ? responsible : undefined,
            });
            if (outcome.ok) onDone(outcome);
            else setError(outcome.error);
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium">Decisão</legend>
          {d.options.map((option) => (
            <label key={option} className="flex items-start gap-2 rounded-lg border border-border p-3 text-sm has-checked:border-primary has-checked:bg-primary-soft">
              <input type="radio" name="resolution" value={option} checked={resolution === option} onChange={() => setResolution(option)} className="mt-0.5 accent-[var(--primary)]" />
              {RESOLUTION_LABEL[option]}
            </label>
          ))}
        </fieldset>
        {needsResponsible && (
          <Field label="Responsável pela perda" htmlFor="responsible" required>
            <Select id="responsible" value={responsible} onChange={(e) => setResponsible(e.target.value as Responsible | '')} required>
              <option value="" disabled>
                Escolha
              </option>
              {(Object.keys(RESPONSIBLE_LABEL) as Responsible[]).map((r) => (
                <option key={r} value={r}>
                  {RESPONSIBLE_LABEL[r]}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Justificação" htmlFor="resolve-comment" required hint="Mínimo 3 caracteres">
          <Textarea id="resolve-comment" value={comment} onChange={(e) => setComment(e.target.value)} required minLength={3} maxLength={500} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button type="submit" disabled={pending || !resolution || comment.trim().length < 3 || (needsResponsible && !responsible)}>
            {pending && <Loader2 className="animate-spin" aria-hidden />} Confirmar decisão
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function DisputeDialog({
  transferId,
  discrepancy: d,
  onClose,
  onDone,
}: {
  transferId: string;
  discrepancy: TransferDiscrepancy;
  onClose: () => void;
  onDone: (result: CommandResult) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open onClose={onClose} title="Contestar divergência" description="A decisão passa para arbitragem do administrador.">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const outcome = await disputeDiscrepancy(transferId, { discrepancyId: d.id, reason });
            if (outcome.ok) onDone(outcome);
            else setError(outcome.error);
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Motivo da contestação" htmlFor="dispute-reason" required>
          <Textarea id="dispute-reason" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={500} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button type="submit" variant="danger" disabled={pending || reason.trim().length < 3}>
            {pending && <Loader2 className="animate-spin" aria-hidden />} Contestar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
