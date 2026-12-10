'use client';

import { Copy, Forward, Loader2, MoreHorizontal, PackageCheck, Pencil, Search, Send, Trash2, X, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { DropdownMenu, MenuItem } from '@/components/ui/dropdown-menu';
import { Field } from '@/components/ui/field';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import type { CommandResult } from '@/features/transfers/actions/transfer-actions';
import { cn, formatQuantity } from '@/lib/utils';
import {
  closeRequisitionBalance,
  duplicateRequisition,
  fulfilRequisition,
  redirectRequisition,
  runRequisitionCommand,
  runRequisitionReasonCommand,
} from '../actions/requisition-actions';
import { ACTION_LABEL } from '../labels';
import { REQUISITION_ROUTES } from '../routes';
import type { RequisitionAction, RequisitionDetail, RequisitionPointOption } from '../types';
import { SupplyingAvailabilityCell } from './RequisitionEditor';

type ReasonCommand = 'refuse' | 'cancel';

const REASON_DIALOG: Record<ReasonCommand, { title: string; description: string; confirm: string }> = {
  refuse: {
    title: 'Recusar requisição',
    description: 'O requisitante verá o motivo. Poderá duplicar a requisição e enviá-la a outro ponto fornecedor.',
    confirm: 'Recusar',
  },
  cancel: { title: 'Cancelar requisição', description: 'A requisição deixa de poder ser atendida.', confirm: 'Cancelar requisição' },
};

function groupByUnit(points: RequisitionPointOption[]) {
  const groups = new Map<string, { label: string; points: RequisitionPointOption[] }>();
  for (const p of points) {
    const group = groups.get(p.businessUnitId) ?? { label: `${p.businessUnitName} (${p.businessUnitCode})`, points: [] };
    group.points.push(p);
    groups.set(p.businessUnitId, group);
  }
  return [...groups.values()];
}

/** Barra de ações do detalhe — só mostra o que a API permite a este utilizador (UC-T09). */
export function RequisitionActions({ requisition, supplyingOptions }: { requisition: RequisitionDetail; supplyingOptions: RequisitionPointOption[] }) {
  const router = useRouter();
  const id = requisition.header.id;
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [reasonFor, setReasonFor] = useState<ReasonCommand | null>(null);
  const [dialog, setDialog] = useState<'fulfil' | 'close' | 'redirect' | 'duplicate' | 'delete' | null>(null);
  const has = (a: RequisitionAction) => requisition.actions.includes(a);
  // Pontos alternativos: nem o requisitante nem o fornecedor atual.
  const alternatives = supplyingOptions.filter((p) => p.id !== requisition.header.requestingStockPointId && p.id !== requisition.header.supplyingStockPointId);

  const run = (command: 'submit' | 'start-analysis' | 'delete') =>
    startTransition(async () => {
      const outcome = await runRequisitionCommand(id, command);
      setResult(outcome);
      if (!outcome.ok) return;
      if (command === 'delete') router.push(REQUISITION_ROUTES.list);
      else router.refresh();
    });

  const done = (outcome: CommandResult, goTo?: string) => {
    setDialog(null);
    setReasonFor(null);
    setResult(outcome);
    if (outcome.ok && goTo) router.push(`${goTo}?msg=${encodeURIComponent(outcome.message ?? '')}`);
    else router.refresh();
  };

  const secondary: { action: RequisitionAction; icon: typeof Copy; onSelect: () => void; danger?: boolean }[] = [];
  if (has('DUPLICATE')) secondary.push({ action: 'DUPLICATE', icon: Copy, onSelect: () => setDialog('duplicate') });
  if (has('CANCEL')) secondary.push({ action: 'CANCEL', icon: X, onSelect: () => setReasonFor('cancel'), danger: true });
  if (has('DELETE')) secondary.push({ action: 'DELETE', icon: Trash2, onSelect: () => setDialog('delete'), danger: true });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {has('EDIT') && (
          <Link href={REQUISITION_ROUTES.edit(id)} className={buttonVariants({ variant: 'secondary' })}>
            <Pencil aria-hidden /> Editar
          </Link>
        )}
        {has('SUBMIT') && (
          <Button onClick={() => run('submit')} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />} Submeter
          </Button>
        )}
        {has('START_ANALYSIS') && (
          <Button variant="secondary" onClick={() => run('start-analysis')} disabled={pending}>
            <Search aria-hidden /> Iniciar análise
          </Button>
        )}
        {has('REFUSE') && (
          <Button variant="secondary" onClick={() => setReasonFor('refuse')} disabled={pending}>
            <XCircle aria-hidden /> Recusar
          </Button>
        )}
        {has('FULFIL') && (
          <Button onClick={() => setDialog('fulfil')} disabled={pending}>
            <PackageCheck aria-hidden /> Atender
          </Button>
        )}
        {has('REDIRECT') && (
          <Button variant="secondary" onClick={() => setDialog('redirect')} disabled={pending || alternatives.length === 0}>
            <Forward aria-hidden /> Redirecionar saldo
          </Button>
        )}
        {has('CLOSE_BALANCE') && (
          <Button variant="secondary" onClick={() => setDialog('close')} disabled={pending}>
            <XCircle aria-hidden /> Fechar saldo
          </Button>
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

      {reasonFor && <ReasonDialog command={reasonFor} requisitionId={id} onClose={() => setReasonFor(null)} onDone={(o) => done(o)} />}
      {dialog === 'fulfil' && <FulfilDialog requisition={requisition} onClose={() => setDialog(null)} onDone={(o) => done(o)} />}
      {dialog === 'close' && <CloseBalanceDialog requisition={requisition} onClose={() => setDialog(null)} onDone={(o) => done(o)} />}
      {dialog === 'redirect' && (
        <PointDialog
          mode="redirect"
          requisition={requisition}
          options={alternatives}
          onClose={() => setDialog(null)}
          onDone={(o) => done(o, o.ok && o.id ? REQUISITION_ROUTES.detail(o.id) : undefined)}
        />
      )}
      {dialog === 'duplicate' && (
        <PointDialog
          mode="duplicate"
          requisition={requisition}
          options={supplyingOptions.filter((p) => p.id !== requisition.header.requestingStockPointId)}
          onClose={() => setDialog(null)}
          onDone={(o) => done(o, o.ok && o.id ? REQUISITION_ROUTES.edit(o.id) : undefined)}
        />
      )}

      <Dialog open={dialog === 'delete'} onClose={() => setDialog(null)} title="Eliminar rascunho" description="O rascunho será eliminado definitivamente.">
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDialog(null)}>
            Manter
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() => {
              setDialog(null);
              run('delete');
            }}
          >
            <Trash2 aria-hidden /> Eliminar
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function ReasonDialog({
  command,
  requisitionId,
  onClose,
  onDone,
}: {
  command: ReasonCommand;
  requisitionId: string;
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
            const outcome = await runRequisitionReasonCommand(requisitionId, command, reason);
            if (outcome.ok) onDone(outcome);
            else setError(outcome.error);
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Motivo" htmlFor="reason" required hint="Mínimo 3 caracteres; fica no histórico da requisição">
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

/** Passos 5–7 e A3 — quantidades a atender (por omissão: mín(por atender, disponível)). */
function FulfilDialog({ requisition, onClose, onDone }: { requisition: RequisitionDetail; onClose: () => void; onDone: (result: CommandResult) => void }) {
  const open = requisition.lines.filter((l) => l.remaining > 0);
  const [qty, setQty] = useState<Record<string, string>>(() => Object.fromEntries(open.map((l) => [l.id, String(l.suggestedQty ?? 0)])));
  const [keepOpen, setKeepOpen] = useState(true);
  const [comment, setComment] = useState('');
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();

  const value = (lineId: string) => Number((qty[lineId] ?? '0').replace(',', '.')) || 0;
  const total = open.reduce((acc, l) => acc + value(l.id), 0);
  const leavesBalance = open.some((l) => value(l.id) < l.remaining - 1e-9);
  const invalid = open.some((l) => {
    const v = value(l.id);
    const available = l.supplyingStock.detailed ? l.supplyingStock.available : Infinity;
    return v < 0 || v > l.remaining + 1e-9 || v > available + 1e-9;
  });

  const submit = () =>
    startTransition(async () => {
      const outcome = await fulfilRequisition(requisition.header.id, {
        lines: open.map((l) => ({ lineId: l.id, quantity: value(l.id) })),
        keepBalanceOpen: leavesBalance && keepOpen,
        comment: comment.trim() || undefined,
      });
      if (outcome.ok) onDone(outcome);
      else setResult(outcome);
    });

  return (
    <Dialog
      open
      onClose={onClose}
      title="Atender requisição"
      description={`É gerada uma remessa Aprovada de ${requisition.supplying.name} para ${requisition.requesting.name}, com o stock reservado. Use 0 para não enviar um produto agora.`}
      className="w-[min(100%-2rem,60rem)]"
    >
      <div className="space-y-4">
        {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
        <Table>
          <THead>
            <tr>
              <TH>Produto</TH>
              <TH className="text-right">Pedida</TH>
              <TH className="text-right">Atendida</TH>
              <TH className="text-right">Por atender</TH>
              <TH className="text-right">Disponível</TH>
              <TH>Atender agora</TH>
            </tr>
          </THead>
          <TBody>
            {open.map((l) => {
              const v = value(l.id);
              const available = l.supplyingStock.detailed ? l.supplyingStock.available : null;
              const overStock = available !== null && v > available + 1e-9;
              const overRemaining = v > l.remaining + 1e-9;
              const shortfall = result && !result.ok ? result.shortfalls?.find((s) => s.productId === l.productId) : undefined;
              return (
                <TR key={l.id} className="align-top">
                  <TD>
                    <p className="font-medium">{l.product.name}</p>
                    <p className="font-mono text-xs text-muted">{l.product.sku}</p>
                    {overRemaining && <p className="mt-1 text-xs text-status-out">Excede a quantidade por atender</p>}
                    {(overStock || shortfall) && <p className="mt-1 text-xs text-status-out">Excede o disponível no ponto fornecedor</p>}
                    {v > 0 && v < l.remaining - 1e-9 && !overStock && <p className="mt-1 text-xs text-status-low">Atendimento parcial</p>}
                  </TD>
                  <TD className="text-right tabular-nums">
                    {formatQuantity(l.requestedQty)} <span className="text-xs text-muted">{l.product.unitCode}</span>
                  </TD>
                  <TD className="text-right tabular-nums">{formatQuantity(l.fulfilledQty)}</TD>
                  <TD className="text-right tabular-nums">{formatQuantity(l.remaining)}</TD>
                  <TD className="text-right">
                    <SupplyingAvailabilityCell availability={l.supplyingStock} unitCode={l.product.unitCode} requested={v} />
                  </TD>
                  <TD>
                    <label htmlFor={`ff-${l.id}`} className="sr-only">
                      Quantidade a atender de {l.product.name}
                    </label>
                    <Input
                      id={`ff-${l.id}`}
                      type="number"
                      min={0}
                      max={l.remaining}
                      step="any"
                      className="w-24 text-right"
                      value={qty[l.id] ?? ''}
                      aria-invalid={overStock || overRemaining}
                      onChange={(e) => setQty((c) => ({ ...c, [l.id]: e.target.value }))}
                    />
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
        {leavesBalance && (
          <label className="flex items-start gap-2 rounded-lg border border-border p-3 text-sm">
            <Checkbox checked={keepOpen} onChange={(e) => setKeepOpen(e.target.checked)} className="mt-0.5" />
            <span>
              <span className="font-medium">Manter saldo em aberto</span>
              <span className="block text-muted">
                {keepOpen
                  ? 'A requisição fica Atendida Parcialmente e o restante pode ser atendido mais tarde.'
                  : 'O restante é anulado e a requisição fica concluída como Atendida Parcialmente.'}
              </span>
            </span>
          </label>
        )}
        <Field label="Comentário" htmlFor="fulfil-comment">
          <Textarea id="fulfil-comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
        </Field>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-sm text-muted">Total a enviar: {formatQuantity(total)} un.</span>
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button onClick={submit} disabled={pending || invalid || total <= 0}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <PackageCheck aria-hidden />} Gerar remessa
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/** A3 — fechar o saldo em aberto (o restante deixa de ser atendido). */
function CloseBalanceDialog({ requisition, onClose, onDone }: { requisition: RequisitionDetail; onClose: () => void; onDone: (result: CommandResult) => void }) {
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <Dialog
      open
      onClose={onClose}
      title="Fechar saldo"
      description={`Os ${formatQuantity(requisition.totals.remaining)} un. por atender deixam de ser atendidos e a requisição fica concluída como Atendida Parcialmente.`}
    >
      <div className="space-y-4">
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Comentário" htmlFor="close-comment">
          <Textarea id="close-comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const outcome = await closeRequisitionBalance(requisition.header.id, comment.trim() || undefined);
                if (outcome.ok) onDone(outcome);
                else setError(outcome.error);
              })
            }
          >
            {pending && <Loader2 className="animate-spin" aria-hidden />} Fechar saldo
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/** A2 (redirecionar saldo) e A1 (duplicar, opcionalmente para outro fornecedor). */
function PointDialog({
  mode,
  requisition,
  options,
  onClose,
  onDone,
}: {
  mode: 'redirect' | 'duplicate';
  requisition: RequisitionDetail;
  options: RequisitionPointOption[];
  onClose: () => void;
  onDone: (result: CommandResult) => void;
}) {
  const [pointId, setPointId] = useState(mode === 'duplicate' ? requisition.header.supplyingStockPointId : '');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const redirect = mode === 'redirect';

  return (
    <Dialog
      open
      onClose={onClose}
      title={redirect ? 'Redirecionar saldo' : 'Duplicar requisição'}
      description={
        redirect
          ? `É criada e submetida uma nova requisição com os ${formatQuantity(requisition.totals.remaining)} un. por atender para o ponto escolhido; o saldo desta requisição é fechado.`
          : 'É criado um novo rascunho com os mesmos produtos e quantidades. Pode escolher outro ponto fornecedor.'
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const outcome = redirect
              ? await redirectRequisition(requisition.header.id, { supplyingStockPointId: pointId, comment: comment.trim() || undefined })
              : await duplicateRequisition(requisition.header.id, pointId || undefined);
            if (outcome.ok) onDone(outcome);
            else setError(outcome.error);
          });
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        <Field label={redirect ? 'Novo ponto fornecedor' : 'Ponto fornecedor'} htmlFor="point" required={redirect}>
          <Select id="point" value={pointId} onChange={(e) => setPointId(e.target.value)} required={redirect}>
            {redirect && (
              <option value="" disabled>
                Escolha o ponto fornecedor
              </option>
            )}
            {groupByUnit(options).map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.points.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        </Field>
        {redirect && (
          <Field label="Comentário" htmlFor="redirect-comment">
            <Textarea id="redirect-comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
          </Field>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button type="submit" disabled={pending || (redirect && !pointId)}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : redirect ? <Forward aria-hidden /> : <Copy aria-hidden />}
            {redirect ? 'Redirecionar' : 'Duplicar'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
