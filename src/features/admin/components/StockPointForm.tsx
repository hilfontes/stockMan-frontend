'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Checkbox, Input, Select } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { saveStockPoint } from '../actions/admin-actions';
import { STOCK_POINT_TYPES } from '../schemas/admin.schema';
import { STOCK_POINT_TYPE_LABELS, type StockPoint } from '../types';

interface StockPointFormProps {
  point?: StockPoint;
  businessUnits: { id: string; name: string }[];
  readOnly?: boolean;
  notice?: string;
}

const FLAGS = [
  { name: 'sellable', label: 'Ponto de venda' },
  { name: 'canSendTransfers', label: 'Pode enviar remessas' },
  { name: 'canReceiveTransfers', label: 'Pode receber remessas' },
  { name: 'canReceiveFromSuppliers', label: 'Recebe de fornecedores' },
] as const;

/** UC-S02 — Ponto de Stock (armazém, loja, depósito…). A UN não muda depois de criado. */
export function StockPointForm({ point, businessUnits, readOnly, notice }: StockPointFormProps) {
  const [state, formAction] = useActionState(saveStockPoint, null);
  const e = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={formAction} className="space-y-4">
      {notice && !state && <Alert tone="success">{notice}</Alert>}
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}
      {point && <input type="hidden" name="id" value={point.id} />}
      <Card>
        <CardContent>
          <fieldset disabled={readOnly} className="grid gap-4 md:grid-cols-2">
            <Field label="Unidade de Negócio" htmlFor="businessUnitId" required error={e?.businessUnitId} hint={point ? 'Não pode ser alterada' : undefined}>
              <Select id="businessUnitId" name="businessUnitId" defaultValue={point?.businessUnitId ?? (businessUnits.length === 1 ? businessUnits[0]?.id : '')} disabled={!!point} required>
                <option value="" disabled>
                  Escolha a UN
                </option>
                {businessUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tipo" htmlFor="type" required error={e?.type}>
              <Select id="type" name="type" defaultValue={point?.type ?? 'STORE'} required>
                {STOCK_POINT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {STOCK_POINT_TYPE_LABELS[t]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Código" htmlFor="code" required error={e?.code} hint={point ? 'Só pode mudar enquanto não houver movimentos' : undefined}>
              <Input id="code" name="code" defaultValue={point?.code} required maxLength={10} className="uppercase" />
            </Field>
            <Field label="Nome" htmlFor="name" required error={e?.name}>
              <Input id="name" name="name" defaultValue={point?.name} required maxLength={150} />
            </Field>
            <Field label="Morada" htmlFor="address" error={e?.address} className="md:col-span-2">
              <Input id="address" name="address" defaultValue={point?.address ?? ''} maxLength={250} />
            </Field>
            <Field label="Província" htmlFor="province" error={e?.province}>
              <Input id="province" name="province" defaultValue={point?.province ?? ''} maxLength={80} />
            </Field>
            <Field label="Município" htmlFor="municipality" error={e?.municipality}>
              <Input id="municipality" name="municipality" defaultValue={point?.municipality ?? ''} maxLength={80} />
            </Field>
            <Field label="Telefone" htmlFor="phone" error={e?.phone}>
              <Input id="phone" name="phone" type="tel" defaultValue={point?.phone ?? ''} maxLength={30} />
            </Field>
            <Field label="Email" htmlFor="email" error={e?.email}>
              <Input id="email" name="email" type="email" defaultValue={point?.email ?? ''} />
            </Field>
            <div className="grid gap-2 sm:grid-cols-2 md:col-span-2">
              {FLAGS.map((flag) => (
                <label key={flag.name} className="flex items-center gap-2 text-sm">
                  <Checkbox name={flag.name} defaultChecked={point ? point[flag.name] : flag.name !== 'sellable'} />
                  {flag.label}
                </label>
              ))}
            </div>
          </fieldset>
        </CardContent>
      </Card>
      {!readOnly && (
        <div className="flex justify-end">
          <SubmitButton>{point ? 'Guardar alterações' : 'Criar Ponto de Stock'}</SubmitButton>
        </div>
      )}
    </form>
  );
}
