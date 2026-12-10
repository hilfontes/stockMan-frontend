'use client';

import { Loader2, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Select, Textarea } from '@/components/ui/input';
import type { CommandResult } from '@/features/transfers/actions/transfer-actions';
import { resolveSupplierReturn } from '../actions/return-actions';
import { RESOLUTION_LABEL } from '../labels';
import type { SupplierReturnResolution } from '../types';

/** UC-T10 7 — registar (ou corrigir) a resolução com o fornecedor. */
export function ResolutionForm({ returnId, resolution, note }: { returnId: string; resolution: SupplierReturnResolution | null; note: string | null }) {
  const router = useRouter();
  const [value, setValue] = useState<SupplierReturnResolution | ''>(resolution ?? '');
  const [text, setText] = useState(note ?? '');
  const [result, setResult] = useState<CommandResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value) return;
        startTransition(async () => {
          const outcome = await resolveSupplierReturn(returnId, { resolution: value, note: text.trim() || undefined });
          setResult(outcome);
          if (outcome.ok) router.refresh();
        });
      }}
    >
      {result && <Alert tone={result.ok ? 'success' : 'error'}>{result.ok ? result.message : result.error}</Alert>}
      <Field label="Resolução" htmlFor="resolution" required>
        <Select id="resolution" value={value} onChange={(e) => setValue(e.target.value as SupplierReturnResolution)} required>
          <option value="" disabled>
            Escolha a resolução
          </option>
          {(Object.keys(RESOLUTION_LABEL) as SupplierReturnResolution[]).map((r) => (
            <option key={r} value={r}>
              {RESOLUTION_LABEL[r]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Nota" htmlFor="resolution-note" hint="Ex.: nº da nota de crédito, data prevista da substituição">
        <Textarea id="resolution-note" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending || !value}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />} {resolution ? 'Atualizar resolução' : 'Registar resolução'}
        </Button>
      </div>
    </form>
  );
}
