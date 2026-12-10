'use client';

import { Loader2, Truck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Checkbox, Input, Select } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatDate, formatQuantity } from '@/lib/utils';
import { shipTransfer, type CommandResult } from '../actions/transfer-actions';
import { TRANSPORT_LABEL } from '../labels';
import { TRANSFER_ROUTES } from '../routes';
import type { TransferDetail, TransportMode } from '../types';

const num = (v: string | undefined) => {
  const n = Number((v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 1000) / 1000 : 0;
};

/** UC-T04 — Expedir remessa (quantidades, lotes FEFO e transporte). */
export function ShipForm({ transfer }: { transfer: TransferDetail }) {
  const router = useRouter();
  const lines = transfer.lines.filter((l) => (l.approvedQty ?? 0) > 0);
  const [qty, setQty] = useState<Record<string, string>>(() => Object.fromEntries(lines.map((l) => [l.id, String(l.approvedQty ?? 0)])));
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [manualLots, setManualLots] = useState<Record<string, boolean>>({});
  const [lotQty, setLotQty] = useState<Record<string, Record<string, string>>>(() =>
    Object.fromEntries(lines.map((l) => [l.id, Object.fromEntries((l.fefo ?? []).map((a) => [a.lotNumber, String(a.quantity)]))])),
  );
  const [remainder, setRemainder] = useState<'CANCEL' | 'NEW_TRANSFER'>('CANCEL');
  const [volumes, setVolumes] = useState('');
  const [mode, setMode] = useState<TransportMode | ''>('');
  const [carrier, setCarrier] = useState('');
  const [plate, setPlate] = useState('');
  const [driver, setDriver] = useState('');
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();

  const partial = lines.some((l) => num(qty[l.id]) < (l.approvedQty ?? 0));
  const lotMismatch = (lineId: string) => {
    if (!manualLots[lineId]) return false;
    const sum = Object.values(lotQty[lineId] ?? {}).reduce((s, v) => s + num(v), 0);
    return Math.abs(sum - num(qty[lineId])) > 1e-9;
  };

  const submit = () => {
    setResult(null);
    startTransition(async () => {
      const outcome = await shipTransfer(transfer.header.id, {
        lines: lines.map((l) => ({
          lineId: l.id,
          shippedQty: num(qty[l.id]),
          reason: reasons[l.id]?.trim() || undefined,
          lots: manualLots[l.id]
            ? Object.entries(lotQty[l.id] ?? {})
                .map(([lotNumber, q]) => ({ lotNumber, quantity: num(q) }))
                .filter((x) => x.quantity > 0)
            : undefined,
        })),
        remainder,
        volumes: volumes ? Math.max(1, Math.round(Number(volumes))) : undefined,
        transportMode: mode || undefined,
        carrierName: mode === 'CARRIER' ? carrier.trim() || undefined : undefined,
        vehiclePlate: plate.trim() || undefined,
        driverName: driver.trim() || undefined,
      });
      setResult(outcome);
      if (outcome.ok) router.push(`${TRANSFER_ROUTES.detail(transfer.header.id)}?msg=${encodeURIComponent(outcome.message ?? '')}`);
    });
  };

  return (
    <div className="space-y-5">
      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Quantidades a expedir</CardTitle>
          <span className="text-sm text-muted">Os produtos com validade saem por FEFO (primeiro a expirar, primeiro a sair)</span>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <Table>
            <THead>
              <tr>
                <TH>Produto</TH>
                <TH className="text-right">Aprovada</TH>
                <TH>Expedir</TH>
                <TH>Lotes</TH>
              </tr>
            </THead>
            <TBody>
              {lines.map((l) => {
                const shipped = num(qty[l.id]);
                const approved = l.approvedQty ?? 0;
                const reduced = shipped < approved;
                const over = shipped > approved;
                const validLots = (l.lotOptions ?? []).filter((o) => !o.expired);
                const expiredLots = (l.lotOptions ?? []).filter((o) => o.expired);
                const fefoTotal = (l.fefo ?? []).reduce((s, a) => s + a.quantity, 0);
                return (
                  <TR key={l.id} className="align-top">
                    <TD>
                      <p className="font-medium">{l.product.name}</p>
                      <p className="font-mono text-xs text-muted">
                        {l.product.sku}
                        {l.lotNumber && ` · Lote pedido ${l.lotNumber}`}
                      </p>
                    </TD>
                    <TD className="text-right tabular-nums">
                      {formatQuantity(approved)} <span className="text-xs text-muted">{l.product.unitCode}</span>
                    </TD>
                    <TD className="space-y-2">
                      <label htmlFor={`sq-${l.id}`} className="sr-only">
                        Quantidade a expedir de {l.product.name}
                      </label>
                      <Input
                        id={`sq-${l.id}`}
                        type="number"
                        min={0}
                        max={approved}
                        step="any"
                        className="w-28 text-right"
                        value={qty[l.id] ?? ''}
                        aria-invalid={over}
                        onChange={(e) => setQty((c) => ({ ...c, [l.id]: e.target.value }))}
                      />
                      {over && <p className="text-xs text-status-out">Não pode exceder a quantidade aprovada</p>}
                      {reduced && (
                        <>
                          <label htmlFor={`sr-${l.id}`} className="sr-only">
                            Motivo da redução de {l.product.name}
                          </label>
                          <Input
                            id={`sr-${l.id}`}
                            placeholder="Motivo da redução (obrigatório)"
                            className="min-w-48"
                            maxLength={250}
                            value={reasons[l.id] ?? ''}
                            aria-invalid={!reasons[l.id]?.trim()}
                            onChange={(e) => setReasons((c) => ({ ...c, [l.id]: e.target.value }))}
                          />
                        </>
                      )}
                    </TD>
                    <TD className="min-w-64">
                      {!l.product.tracksExpiry ? (
                        <span className="text-muted">—</span>
                      ) : (
                        <div className="space-y-2 text-xs">
                          {!manualLots[l.id] ? (
                            <>
                              <ul className="space-y-0.5">
                                {(l.fefo ?? []).map((a) => (
                                  <li key={a.lotNumber}>
                                    Lote <span className="font-mono">{a.lotNumber}</span> · val. {formatDate(a.expiryDate)} · {formatQuantity(a.quantity)}
                                  </li>
                                ))}
                              </ul>
                              {fefoTotal + 1e-9 < approved && <p className="text-status-out">Lotes válidos insuficientes na origem</p>}
                            </>
                          ) : (
                            <ul className="space-y-1">
                              {validLots.map((o) => (
                                <li key={o.lotNumber} className="flex items-center gap-2">
                                  <label htmlFor={`lot-${l.id}-${o.lotNumber}`} className="min-w-0 flex-1">
                                    <span className="font-mono">{o.lotNumber}</span> · val. {formatDate(o.expiryDate)} · disp. {formatQuantity(o.quantity)}
                                  </label>
                                  <Input
                                    id={`lot-${l.id}-${o.lotNumber}`}
                                    type="number"
                                    min={0}
                                    max={o.quantity}
                                    step="any"
                                    className="h-8 w-20 text-right"
                                    value={lotQty[l.id]?.[o.lotNumber] ?? ''}
                                    onChange={(e) => setLotQty((c) => ({ ...c, [l.id]: { ...c[l.id], [o.lotNumber]: e.target.value } }))}
                                  />
                                </li>
                              ))}
                              {lotMismatch(l.id) && <li className="text-status-out">A soma dos lotes tem de ser igual à quantidade a expedir</li>}
                            </ul>
                          )}
                          {expiredLots.length > 0 && (
                            <p className="text-status-out">
                              {expiredLots.length} lote(s) expirado(s) não podem ser expedidos: {expiredLots.map((o) => o.lotNumber).join(', ')}
                            </p>
                          )}
                          {validLots.length > 1 && (
                            <label className="flex items-center gap-2 text-muted">
                              <Checkbox checked={!!manualLots[l.id]} onChange={(e) => setManualLots((c) => ({ ...c, [l.id]: e.target.checked }))} />
                              Escolher lotes manualmente
                            </label>
                          )}
                        </div>
                      )}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {partial && (
        <Card>
          <CardHeader>
            <CardTitle>Saldo não expedido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <label className="flex items-start gap-2">
              <input type="radio" name="remainder" checked={remainder === 'CANCEL'} onChange={() => setRemainder('CANCEL')} className="mt-0.5 accent-[var(--primary)]" />
              <span>
                <span className="font-medium">Cancelar o saldo</span> — a reserva da diferença é libertada na origem.
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" name="remainder" checked={remainder === 'NEW_TRANSFER'} onChange={() => setRemainder('NEW_TRANSFER')} className="mt-0.5 accent-[var(--primary)]" />
              <span>
                <span className="font-medium">Criar nova remessa com o saldo</span> — fica aprovada e com o stock reservado, para expedir mais tarde.
              </span>
            </label>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Transporte</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Volumes" htmlFor="volumes" hint="Caixas, paletes…">
            <Input id="volumes" type="number" min={1} step={1} value={volumes} onChange={(e) => setVolumes(e.target.value)} />
          </Field>
          <Field label="Meio de transporte" htmlFor="transportMode">
            <Select id="transportMode" value={mode} onChange={(e) => setMode(e.target.value as TransportMode | '')}>
              <option value="">Não indicado</option>
              {(Object.keys(TRANSPORT_LABEL) as TransportMode[]).map((m) => (
                <option key={m} value={m}>
                  {TRANSPORT_LABEL[m]}
                </option>
              ))}
            </Select>
          </Field>
          {mode === 'CARRIER' && (
            <Field label="Transportadora" htmlFor="carrierName">
              <Input id="carrierName" value={carrier} onChange={(e) => setCarrier(e.target.value)} maxLength={120} />
            </Field>
          )}
          <Field label="Matrícula" htmlFor="vehiclePlate">
            <Input id="vehiclePlate" value={plate} onChange={(e) => setPlate(e.target.value)} maxLength={20} className="uppercase" placeholder="LD-00-00-AA" />
          </Field>
          <Field label="Motorista / Portador" htmlFor="driverName">
            <Input id="driverName" value={driver} onChange={(e) => setDriver(e.target.value)} maxLength={120} />
          </Field>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <p className={cn('text-sm text-muted')}>Ao confirmar, o stock sai da origem e fica em trânsito até à receção.</p>
        <Button variant="secondary" size="lg" onClick={() => router.back()} disabled={pending}>
          Voltar
        </Button>
        <Button size="lg" onClick={submit} disabled={pending || lines.some((l) => num(qty[l.id]) > (l.approvedQty ?? 0) || lotMismatch(l.id))}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Truck aria-hidden />} Confirmar expedição
        </Button>
      </div>
    </div>
  );
}
