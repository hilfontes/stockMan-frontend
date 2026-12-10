'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { createUnitOfMeasure } from '../actions/create-unit';

export function UnitOfMeasureForm() {
  const [state, action] = useActionState(createUnitOfMeasure, null);
  const e = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="space-y-3">
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Código" htmlFor="uom-code" required error={e?.code} className="w-32">
          <Input id="uom-code" name="code" required maxLength={6} className="uppercase" />
        </Field>
        <Field label="Nome" htmlFor="uom-name" required error={e?.name} className="min-w-48 flex-1">
          <Input id="uom-name" name="name" required maxLength={40} />
        </Field>
        <SubmitButton>Adicionar</SubmitButton>
      </div>
    </form>
  );
}
