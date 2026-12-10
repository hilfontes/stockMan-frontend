'use client';

import { CheckCheck, Loader2, PackageCheck, Save, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatDate, formatDateTime, formatQuantity } from '@/lib/utils';
import { receiveTransfer, type CatalogProduct, type CommandResult, type ReceiveInput } from '../actions/transfer-actions';
import { TRANSFER_ROUTES } from '../routes';
import type { TransferDetail } from '../types';
import { ProductPicker } from './ProductPicker';

interface Row {
  key: string;
  lineId: string;
  lotNumber: string | null;
  expiryDate: string | null;
  name: string;
  sku: string;
  unitCode: string;
  /** null em receção às cegas */
  shipped: number | null;
}

interface Count {
  received: string;
  damaged: string;
  notes: string;
}

interface Unexpected {
  key: string;
  product: CatalogProduct;
  received: string;
  damaged: string;
  lotNumber: string;
  expiryDate: string;
  notes: string;
}

const num = (v: string | undefined) => {
  const n = Number((v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 1000) / 1000 : 0;
};
const filled = (v: string | undefined) => (v ?? '').trim() !== '';

/** UC-T05 — Conferência e receção da remessa (por linha e lote). */
export function ReceiveForm({ transfer }: { transfer: TransferDetail }) {
  const router = useRouter();
  const blind = transfer.blind;
  const draft = transfer.header.receivingDraft;

  const rows: Row[] = useMemo(
    () =>
      transfer.lines
        .filter((l) => (blind ? (l.approvedQty ?? 0) : (l.shippedQty ?? 0)) > 0)
        .flatMap((l): Row[] =>
          l.lots.length
            ? l.lots.map((lot) => ({
                key: `${l.id}|${lot.lotNumber}`,
                lineId: l.id,
                lotNumber: lot.lotNumber,
                expiryDate: lot.expiryDate,
                name: l.product.name,
                sku: l.product.sku,
                unitCode: l.product.unitCode,
                shipped: blind ? null : lot.shippedQty,
              }))
            : [{ key: `${l.id}|`, lineId: l.id, lotNumber: null, expiryDate: null, name: l.product.name, sku: l.product.sku, unitCode: l.product.unitCode, shipped: blind ? null : l.shippedQty }],
        ),
    [transfer.lines, blind],
  );

  const [counts, setCounts] = useState<Record<string, Count>>(() => {
    const initial: Record<string, Count> = {};
    for (const r of rows) {
      const saved = draft?.lines.find((d) => d.lineId === r.lineId && (d.lotNumber ?? null) === r.lotNumber);
      initial[r.key] = {
        received: saved ? String(saved.receivedQty) : '',
        damaged: saved?.damagedQty ? String(saved.damagedQty) : '',
        notes: saved?.notes ?? '',
      };
    }
    return initial;
  });
  const [unexpected, setUnexpected] = useState<Unexpected[]>([]);
  const [volumes, setVolumes] = useState(draft?.receivedVolumes != null ? String(draft.receivedVolumes) : '');
  const [result, setResult] = useState<CommandResult | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  const setCount = (key: string, changes: Partial<Count>) =>
    setCounts((c) => ({ ...c, [key]: { received: '', damaged: '', notes: '', ...c[key], ...changes } }));
  const missing = rows.filter((r) => !filled(counts[r.key]?.received));
  const differences = rows.filter((r) => {
    if (r.shipped === null) return false;
    const c = counts[r.key];
    return filled(c?.received) && (Math.abs(num(c?.received) + num(c?.damaged) - r.shipped) > 1e-9 || num(c?.damaged) > 0);
  });

  const payload = (confirm: boolean): ReceiveInput => ({
    confirm,
    receivedVolumes: volumes ? Math.max(0, Math.round(Number(volumes))) : undefined,
    lines: rows
      .filter((r) => filled(counts[r.key]?.received))
      .map((r) => ({
        lineId: r.lineId,
        lotNumber: r.lotNumber ?? undefined,
        receivedQty: num(counts[r.key]?.received),
        damagedQty: num(counts[r.key]?.damaged) || undefined,
        notes: counts[r.key]?.notes.trim() || undefined,
      })),
    unexpected: unexpected.map((u) => ({
      productId: u.product.id,
      receivedQty: num(u.received),
      damagedQty: num(u.damaged) || undefined,
      lotNumber: u.lotNumber.trim() || undefined,
      expiryDate: u.expiryDate || undefined,
      notes: u.notes.trim() || undefined,
    })),
  });

  const send = (confirm: boolean) => {
    setResult(null);
    setConfirming(false);
    startTransition(async () => {
      const outcome = await receiveTransfer(transfer.header.id, payload(confirm));
      setResult(outcome);
      if (outcome.ok && confirm) router.push(`${TRANSFER_ROUTES.detail(transfer.header.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
      else if (outcome.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {draft && !result && (
        <Alert tone="info">
          Conferência retomada: guardada por {draft.savedBy} em {formatDateTime(draft.savedAt)}.
        </Alert>
      )}
      {blind && <Alert tone="info">Receção às cegas: conte a mercadoria recebida sem ver as quantidades expedidas. As diferenças são apuradas na confirmação.</Alert>}
      {result && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Conferência</CardTitle>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-muted">
              {rows.length - missing.length} de {rows.length} linha(s) conferida(s)
            </span>
            {!blind && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCounts((c) => Object.fromEntries(rows.map((r) => [r.key, { received: String(r.shipped ?? 0), damaged: '', notes: c[r.key]?.notes ?? '' }])))}
              >
                <CheckCheck aria-hidden /> Tudo conforme
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <Table>
            <THead>
              <tr>
                <TH>Produto / Lote</TH>
                {!blind && <TH className="text-right">Expedida</TH>}
                <TH>Recebida conforme</TH>
                <TH>Danificada</TH>
                {!blind && <TH>Diferença</TH>}
                <TH>Notas</TH>
              </tr>
            </THead>
            <TBody>
              {rows.map((r) => {
                const c = counts[r.key];
                const diff = r.shipped !== null && filled(c?.received) ? Math.round((num(c?.received) + num(c?.damaged) - r.shipped) * 1000) / 1000 : null;
                return (
                  <TR key={r.key} className="align-top">
                    <TD>
                      <p className="font-medium">{r.name}</p>
                      <p className="font-mono text-xs text-muted">
                        {r.sku}
                        {r.lotNumber && ` · Lote ${r.lotNumber} (val. ${formatDate(r.expiryDate)})`}
                      </p>
                    </TD>
                    {!blind && (
                      <TD className="text-right tabular-nums">
                        {formatQuantity(r.shipped ?? 0)} <span className="text-xs text-muted">{r.unitCode}</span>
                      </TD>
                    )}
                    <TD>
                      <label htmlFor={`rq-${r.key}`} className="sr-only">
                        Quantidade recebida conforme de {r.name}
                      </label>
                      <Input
                        id={`rq-${r.key}`}
                        type="number"
                        min={0}
                        step="any"
                        className="w-28 text-right"
                        value={c?.received ?? ''}
                        onChange={(e) => setCount(r.key, { received: e.target.value })}
                      />
                    </TD>
                    <TD>
                      <label htmlFor={`rd-${r.key}`} className="sr-only">
                        Quantidade danificada de {r.name}
                      </label>
                      <Input
                        id={`rd-${r.key}`}
                        type="number"
                        min={0}
                        step="any"
                        className="w-24 text-right"
                        value={c?.damaged ?? ''}
                        onChange={(e) => setCount(r.key, { damaged: e.target.value })}
                      />
                    </TD>
                    {!blind && (
                      <TD>
                        {diff === null ? (
                          <span className="text-muted">—</span>
                        ) : diff === 0 && !num(c?.damaged) ? (
                          <Badge tone="ok">Conforme</Badge>
                        ) : (
                          <span className="flex flex-wrap gap-1">
                            {diff < 0 && <Badge tone="out">Falta {formatQuantity(-diff)}</Badge>}
                            {diff > 0 && <Badge tone="excess">Sobra {formatQuantity(diff)}</Badge>}
                            {num(c?.damaged) > 0 && <Badge tone="low">Dano {formatQuantity(num(c?.damaged))}</Badge>}
                          </span>
                        )}
                      </TD>
                    )}
                    <TD>
                      <label htmlFor={`rn-${r.key}`} className="sr-only">
                        Notas de {r.name}
                      </label>
                      <Input id={`rn-${r.key}`} className="min-w-40" maxLength={250} value={c?.notes ?? ''} onChange={(e) => setCount(r.key, { notes: e.target.value })} />
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Produtos não previstos</CardTitle>
          <span className="text-sm text-muted">Mercadoria recebida que não consta da remessa (fica como sobra a tratar)</span>
        </CardHeader>
        <CardContent className="space-y-3">
          <ProductPicker
            label="Adicionar produto não previsto"
            onPick={(product) =>
              setUnexpected((list) =>
                list.some((u) => u.product.id === product.id)
                  ? list
                  : [...list, { key: `${product.id}-${list.length}`, product, received: '1', damaged: '', lotNumber: '', expiryDate: '', notes: '' }],
              )
            }
          />
          {unexpected.length > 0 && (
            <Table>
              <THead>
                <tr>
                  <TH>Produto</TH>
                  <TH>Recebida</TH>
                  <TH>Danificada</TH>
                  <TH>Lote / Validade</TH>
                  <TH>Notas</TH>
                  <TH className="w-10">
                    <span className="sr-only">Remover</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {unexpected.map((u) => {
                  const set = (changes: Partial<Unexpected>) => setUnexpected((list) => list.map((x) => (x.key === u.key ? { ...x, ...changes } : x)));
                  return (
                    <TR key={u.key} className="align-top">
                      <TD>
                        <p className="font-medium">{u.product.name}</p>
                        <p className="font-mono text-xs text-muted">{u.product.sku}</p>
                      </TD>
                      <TD>
                        <Input aria-label={`Recebida de ${u.product.name}`} type="number" min={0} step="any" className="w-24 text-right" value={u.received} onChange={(e) => set({ received: e.target.value })} />
                      </TD>
                      <TD>
                        <Input aria-label={`Danificada de ${u.product.name}`} type="number" min={0} step="any" className="w-24 text-right" value={u.damaged} onChange={(e) => set({ damaged: e.target.value })} />
                      </TD>
                      <TD>
                        {u.product.tracksExpiry ? (
                          <div className="flex gap-1">
                            <Input aria-label={`Lote de ${u.product.name}`} placeholder="Lote" className="w-28" maxLength={60} value={u.lotNumber} onChange={(e) => set({ lotNumber: e.target.value })} />
                            <Input aria-label={`Validade de ${u.product.name}`} type="date" className="w-auto" value={u.expiryDate} onChange={(e) => set({ expiryDate: e.target.value })} />
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </TD>
                      <TD>
                        <Input aria-label={`Notas de ${u.product.name}`} className="min-w-40" maxLength={250} value={u.notes} onChange={(e) => set({ notes: e.target.value })} />
                      </TD>
                      <TD>
                        <Button variant="ghost" size="icon" aria-label={`Remover ${u.product.name}`} onClick={() => setUnexpected((list) => list.filter((x) => x.key !== u.key))}>
                          <Trash2 aria-hidden />
                        </Button>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-4">
          <Field label="Volumes recebidos" htmlFor="receivedVolumes" hint={transfer.header.volumes && !blind ? `Expedidos: ${transfer.header.volumes}` : undefined}>
            <Input id="receivedVolumes" type="number" min={0} step={1} className="w-32" value={volumes} onChange={(e) => setVolumes(e.target.value)} />
          </Field>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button variant="secondary" size="lg" onClick={() => send(false)} disabled={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />} Guardar conferência
            </Button>
            <Button size="lg" onClick={() => setConfirming(true)} disabled={pending || missing.length > 0}>
              <PackageCheck aria-hidden /> Confirmar receção
            </Button>
          </div>
          {missing.length > 0 && <p className="w-full text-right text-xs text-muted">Confira todas as linhas para poder confirmar ({missing.length} em falta).</p>}
        </CardContent>
      </Card>

      <Dialog open={confirming} onClose={() => setConfirming(false)} title="Confirmar receção" description="O stock conforme entra no destino. Esta operação não pode ser desfeita.">
        <div className="space-y-4 text-sm">
          {blind ? (
            <p>As diferenças face ao expedido serão apuradas automaticamente e registadas como divergências.</p>
          ) : differences.length + unexpected.length > 0 ? (
            <Alert tone="info">
              {differences.length + unexpected.length} linha(s) com diferenças: a remessa ficará &quot;Com Divergências&quot; até serem tratadas.
            </Alert>
          ) : (
            <p>Tudo conforme o expedido.</p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Voltar
            </Button>
            <Button onClick={() => send(true)} disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden />} Confirmar
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
