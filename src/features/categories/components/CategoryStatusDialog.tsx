'use client';

import { useActionState, useEffect } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { changeCategoryStatus } from '../actions/category-actions';
import type { Category } from '../types';

interface CategoryStatusDialogProps {
  category: Category | null;
  targets: Category[];
  onClose: () => void;
}

/** UC-S04 A3 — Desativar (com destino dos produtos ativos) ou reativar. */
export function CategoryStatusDialog({ category, targets, onClose }: CategoryStatusDialogProps) {
  const [state, formAction] = useActionState(changeCategoryStatus, null);
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);

  if (!category) return null;
  const deactivating = category.status === 'ACTIVE';
  const products = category.productCount ?? 0;

  return (
    <Dialog
      open
      onClose={onClose}
      title={deactivating ? `Desativar "${category.name}"` : `Reativar "${category.name}"`}
      description={deactivating ? 'A categoria deixa de aparecer na navegação e em novos produtos.' : undefined}
    >
      <form action={formAction} className="space-y-4">
        {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
        <input type="hidden" name="id" value={category.id} />
        <input type="hidden" name="status" value={deactivating ? 'INACTIVE' : 'ACTIVE'} />
        {deactivating && products > 0 && (
          <Field label={`Mover os ${products} produto(s) ativo(s) para`} htmlFor="targetCategoryId" required>
            <Select id="targetCategoryId" name="targetCategoryId" required defaultValue="">
              <option value="" disabled>
                Escolha a categoria de destino
              </option>
              {targets
                .filter((t) => t.id !== category.id && t.parentId !== category.id && t.status === 'ACTIVE')
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.parentId ? `— ${t.name}` : t.name}
                  </option>
                ))}
            </Select>
          </Field>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <SubmitButton variant={deactivating ? 'danger' : 'primary'}>{deactivating ? 'Desativar' : 'Reativar'}</SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
