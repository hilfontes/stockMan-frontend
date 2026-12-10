'use client';

import { ImagePlus } from 'lucide-react';
import Image from 'next/image';
import { useActionState, useEffect, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, Select, Textarea } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { createCategory, updateCategory } from '../actions/category-actions';
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '../schemas/category.schema';
import { categoryImageUrl, type Category } from '../types';

interface CategoryFormDialogProps {
  open: boolean;
  onClose: () => void;
  category?: Category;
  /** Categoria-mãe pré-selecionada ao criar uma subcategoria. */
  parentId?: string;
  parents: Category[];
}

/** UC-S04 — Criar/editar categoria com pré-visualização circular da imagem. */
export function CategoryFormDialog({ open, onClose, category, parentId, parents }: CategoryFormDialogProps) {
  const editing = !!category;
  const [state, formAction] = useActionState(editing ? updateCategory : createCategory, null);
  const [preview, setPreview] = useState<string | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);
  const [selectedParent, setSelectedParent] = useState(category?.parentId ?? parentId ?? '');

  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;
  const existingImage = category?.hasImage ? categoryImageUrl(category, 'md') : null;
  const imageRequired = !selectedParent && !category?.hasImage;

  return (
    <Dialog open={open} onClose={onClose} title={editing ? 'Editar categoria' : 'Nova categoria'} description="As categorias são a única entidade do catálogo com imagem.">
      <form action={formAction} className="space-y-4">
        {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
        {category && <input type="hidden" name="id" value={category.id} />}

        <div className="flex items-center gap-4">
          <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border border-dashed border-border bg-surface-muted">
            {preview || existingImage ? (
              <Image src={preview ?? existingImage ?? ''} alt="Pré-visualização" width={96} height={96} unoptimized className="size-24 object-cover" />
            ) : (
              <ImagePlus className="size-7 text-muted" aria-hidden />
            )}
          </div>
          <Field
            label="Imagem"
            htmlFor="image"
            required={imageRequired}
            error={fieldErrors?.image ?? (clientError ? [clientError] : undefined)}
            hint="JPG, PNG ou WebP · mínimo 200×200 px · até 2 MB"
            className="flex-1"
          >
            <Input
              id="image"
              name="image"
              type="file"
              accept={IMAGE_TYPES.join(',')}
              className="h-auto py-1.5 file:mr-3 file:rounded-md file:border-0 file:bg-primary-soft file:px-3 file:py-1 file:text-sm file:font-medium file:text-link"
              onChange={(event) => {
                const file = event.target.files?.[0];
                setClientError(null);
                if (!file) return setPreview(null);
                if (!IMAGE_TYPES.includes(file.type)) setClientError('Formatos aceites: JPG, PNG ou WebP');
                else if (file.size > MAX_IMAGE_BYTES) setClientError('A imagem não pode exceder 2 MB');
                setPreview(URL.createObjectURL(file));
              }}
            />
          </Field>
        </div>

        <Field label="Nome" htmlFor="name" required error={fieldErrors?.name}>
          <Input id="name" name="name" defaultValue={category?.name} required maxLength={80} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Código" htmlFor="code" error={fieldErrors?.code} hint="Usado como prefixo do SKU automático">
            <Input id="code" name="code" defaultValue={category?.code ?? ''} maxLength={10} className="uppercase" />
          </Field>
          <Field label="Categoria-mãe" htmlFor="parentId" error={fieldErrors?.parentId}>
            <Select id="parentId" name="parentId" value={selectedParent} onChange={(e) => setSelectedParent(e.target.value)}>
              <option value="">— 1.º nível —</option>
              {parents
                .filter((p) => p.id !== category?.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </Select>
          </Field>
        </div>
        <Field label="Descrição" htmlFor="description" error={fieldErrors?.description}>
          <Textarea id="description" name="description" defaultValue={category?.description ?? ''} maxLength={250} />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <SubmitButton disabled={!!clientError}>{editing ? 'Guardar' : 'Criar categoria'}</SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
