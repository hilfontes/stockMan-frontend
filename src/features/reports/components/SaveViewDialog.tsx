'use client';

import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Checkbox, Input } from '@/components/ui/input';
import { saveReportView } from '../actions/report-actions';
import type { ReportFilters, ReportView } from '../types';

interface SaveViewDialogProps {
  open: boolean;
  onClose: () => void;
  reportKey: string;
  filters: ReportFilters;
  /** Vista própria aberta (permite atualizá-la) */
  current?: ReportView;
  onSaved: (message: string) => void;
}

/** UC-S12 A2 — Guardar os filtros atuais como vista (própria ou partilhada com a Organização). */
export function SaveViewDialog({ open, onClose, reportKey, filters, current, onSaved }: SaveViewDialogProps) {
  const [name, setName] = useState(current?.name ?? '');
  const [shared, setShared] = useState(current?.shared ?? false);
  const [replace, setReplace] = useState(!!current);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await saveReportView({ id: replace ? current?.id : undefined, reportKey, name, shared, filters });
      if (result.ok) onSaved(result.message ?? 'Vista guardada');
      else setError(result.error);
    });
  };

  return (
    <Dialog open={open} onClose={onClose} title="Guardar vista" description="Guarda os filtros atuais para reutilizar este relatório.">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label="Nome da vista" htmlFor="view-name" required>
          <Input id="view-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoFocus placeholder="Ex.: Stock das lojas de Luanda" />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={shared} onChange={(e) => setShared(e.target.checked)} />
          Partilhar com os utilizadores da Organização
        </label>
        {current && (
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={replace} onChange={(e) => setReplace(e.target.checked)} />
            Atualizar a vista &quot;{current.name}&quot; (em vez de criar uma nova)
          </label>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={pending || name.trim().length < 2}>
            Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
