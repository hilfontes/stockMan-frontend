'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { createSupplier, updateSupplier } from '../actions/supplier-actions';
import type { Supplier } from '../types';

interface SupplierFormProps {
  supplier?: Supplier;
  readOnly?: boolean;
  notice?: string;
}

/** UC-S14 — Ficha do fornecedor (identificação, contactos e condições). */
export function SupplierForm({ supplier, readOnly = false, notice }: SupplierFormProps) {
  const [state, formAction] = useActionState(supplier ? updateSupplier : createSupplier, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-5">
      {notice && !state && <Alert tone="success">{notice}</Alert>}
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}
      {supplier && <input type="hidden" name="id" value={supplier.id} />}

      <fieldset disabled={readOnly} className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Identificação</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Nome" htmlFor="name" required error={errors?.name} className="md:col-span-2">
              <Input id="name" name="name" defaultValue={supplier?.name} required minLength={2} maxLength={150} />
            </Field>
            <Field label="NIF" htmlFor="nif" required error={errors?.nif} hint="Único na Organização">
              <Input id="nif" name="nif" defaultValue={supplier?.nif} required minLength={5} maxLength={30} className="font-mono uppercase" />
            </Field>
            <Field
              label="Código"
              htmlFor="code"
              error={errors?.code}
              hint={supplier ? '2 a 10 letras, números ou "-"' : 'Vazio = gerado automaticamente (ex.: FOR-0001)'}
            >
              <Input id="code" name="code" defaultValue={supplier?.code} maxLength={10} className="font-mono uppercase" />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contactos</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Pessoa de contacto" htmlFor="contactName" error={errors?.contactName}>
              <Input id="contactName" name="contactName" defaultValue={supplier?.contactName ?? ''} maxLength={120} />
            </Field>
            <Field label="Telefone" htmlFor="phone" error={errors?.phone}>
              <Input id="phone" name="phone" type="tel" defaultValue={supplier?.phone ?? ''} maxLength={30} />
            </Field>
            <Field label="Email" htmlFor="email" error={errors?.email} className="md:col-span-2">
              <Input id="email" name="email" type="email" defaultValue={supplier?.email ?? ''} />
            </Field>
            <Field label="Morada" htmlFor="address" error={errors?.address} className="md:col-span-2">
              <Input id="address" name="address" defaultValue={supplier?.address ?? ''} maxLength={250} />
            </Field>
            <Field label="País" htmlFor="country" error={errors?.country}>
              <Input id="country" name="country" defaultValue={supplier ? (supplier.country ?? '') : 'Angola'} maxLength={80} />
            </Field>
            <Field label="Província" htmlFor="province" error={errors?.province}>
              <Input id="province" name="province" defaultValue={supplier?.province ?? ''} maxLength={80} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Condições</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <Field label="Prazo de entrega (dias)" htmlFor="leadTimeDays" error={errors?.leadTimeDays} hint="Entre 0 e 365 dias">
              <Input id="leadTimeDays" name="leadTimeDays" type="number" min={0} max={365} step={1} defaultValue={supplier?.leadTimeDays ?? ''} />
            </Field>
            <Field label="Observações" htmlFor="notes" error={errors?.notes} className="md:col-span-2">
              <Textarea id="notes" name="notes" defaultValue={supplier?.notes ?? ''} maxLength={1000} />
            </Field>
          </CardContent>
        </Card>
      </fieldset>

      {!readOnly && (
        <div className="flex justify-end">
          <SubmitButton size="lg">{supplier ? 'Guardar alterações' : 'Criar fornecedor'}</SubmitButton>
        </div>
      )}
    </form>
  );
}
