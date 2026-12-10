'use client';

import { Lock, Plus, Trash2 } from 'lucide-react';
import { useActionState, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import type { Category } from '@/features/categories/types';
import { createProduct, updateProduct } from '../actions/product-actions';
import type { Product, UnitOfMeasure } from '../types';

interface ProductFormProps {
  product?: Product;
  categories: Category[];
  units: UnitOfMeasure[];
  readOnly?: boolean;
  notice?: string;
}

/** UC-S05 — Ficha do produto (sem imagem: as imagens existem apenas nas categorias). */
export function ProductForm({ product, categories, units, readOnly = false, notice }: ProductFormProps) {
  const [state, formAction] = useActionState(product ? updateProduct : createProduct, null);
  const [tracksExpiry, setTracksExpiry] = useState(product?.tracksExpiry ?? false);
  const [packagings, setPackagings] = useState(
    (product?.packagings ?? []).map((p, i) => ({ key: i, name: p.name, factor: String(p.factor) })),
  );
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const locked = product?.hasMovements ?? false;

  const topLevel = categories.filter((c) => !c.parentId && (c.status === 'ACTIVE' || c.id === product?.categoryId));
  const childrenOf = (id: string) => categories.filter((c) => c.parentId === id && (c.status === 'ACTIVE' || c.id === product?.categoryId));

  return (
    <form action={formAction} className="space-y-5">
      {notice && !state && <Alert tone="success">{notice}</Alert>}
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}
      {product && <input type="hidden" name="id" value={product.id} />}

      <fieldset disabled={readOnly} className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Identificação</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Nome" htmlFor="name" required error={errors?.name} className="md:col-span-2">
              <Input id="name" name="name" defaultValue={product?.name} required maxLength={150} />
            </Field>
            <Field
              label="SKU"
              htmlFor="sku"
              error={errors?.sku}
              hint={locked ? 'Bloqueado: o produto já tem movimentos' : product ? undefined : 'Vazio = gerado a partir do código da categoria'}
            >
              <div className="relative">
                <Input id="sku" name="sku" defaultValue={product?.sku} readOnly={locked} maxLength={40} className="font-mono uppercase" />
                {locked && <Lock className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden />}
              </div>
            </Field>
            <Field label="Marca" htmlFor="brand" error={errors?.brand}>
              <Input id="brand" name="brand" defaultValue={product?.brand ?? ''} maxLength={80} />
            </Field>
            <Field label="Categoria" htmlFor="categoryId" required error={errors?.categoryId}>
              <Select id="categoryId" name="categoryId" defaultValue={product?.categoryId ?? ''} required>
                <option value="" disabled>
                  Escolha a categoria
                </option>
                {topLevel.map((c) => (
                  <optgroup key={c.id} label={c.name}>
                    <option value={c.id}>{c.name}</option>
                    {childrenOf(c.id).map((child) => (
                      <option key={child.id} value={child.id}>
                        {c.name} › {child.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </Field>
            <Field
              label="Unidade de medida base"
              htmlFor="unitOfMeasureId"
              required
              error={errors?.unitOfMeasureId}
              hint={locked ? 'Bloqueada: o produto já tem movimentos' : undefined}
            >
              {locked && <input type="hidden" name="unitOfMeasureId" value={product?.unitOfMeasureId} />}
              <Select
                id="unitOfMeasureId"
                name={locked ? undefined : 'unitOfMeasureId'}
                defaultValue={product?.unitOfMeasureId ?? ''}
                disabled={locked}
                required
              >
                <option value="" disabled>
                  Escolha a unidade
                </option>
                {units
                  .filter((u) => u.status === 'ACTIVE' || u.id === product?.unitOfMeasureId)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} — {u.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Descrição" htmlFor="description" error={errors?.description} className="md:col-span-2">
              <Textarea id="description" name="description" defaultValue={product?.description ?? ''} maxLength={1000} />
            </Field>
            <Field
              label="Códigos de barras"
              htmlFor="barcodes"
              error={errors?.barcodes}
              hint="Um por linha (ou separados por vírgula); únicos na Organização"
              className="md:col-span-2"
            >
              <Textarea id="barcodes" name="barcodes" defaultValue={product?.barcodes.join('\n') ?? ''} className="font-mono" />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preços e stock</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <Field label="Preço de custo" htmlFor="costPrice" required error={errors?.costPrice} hint="Alterações ficam no histórico de custo">
              <Input id="costPrice" name="costPrice" type="number" min={0} step="0.0001" defaultValue={product?.costPrice ?? ''} required />
            </Field>
            <Field label="Preço de venda" htmlFor="salePrice" error={errors?.salePrice}>
              <Input id="salePrice" name="salePrice" type="number" min={0} step="0.0001" defaultValue={product?.salePrice ?? ''} />
            </Field>
            <Field label="IVA (%)" htmlFor="vatRate" error={errors?.vatRate}>
              <Input id="vatRate" name="vatRate" type="number" min={0} max={100} step="0.01" defaultValue={product?.vatRate ?? ''} />
            </Field>
            <Field label="Stock mínimo (por omissão)" htmlFor="defaultMinStock" error={errors?.defaultMinStock}>
              <Input id="defaultMinStock" name="defaultMinStock" type="number" min={0} step="any" defaultValue={product?.defaultMinStock ?? 0} />
            </Field>
            <Field label="Stock máximo (por omissão)" htmlFor="defaultMaxStock" error={errors?.defaultMaxStock}>
              <Input id="defaultMaxStock" name="defaultMaxStock" type="number" min={0} step="any" defaultValue={product?.defaultMaxStock ?? ''} />
            </Field>
            <div className="space-y-3">
              <label className="flex items-center gap-2 pt-7 text-sm font-medium">
                <Checkbox name="tracksExpiry" checked={tracksExpiry} onChange={(e) => setTracksExpiry(e.target.checked)} />
                Controla lotes e validade
              </label>
            </div>
            {tracksExpiry && (
              <Field label="Alerta de validade (dias)" htmlFor="expiryAlertDays" error={errors?.expiryAlertDays}>
                <Input id="expiryAlertDays" name="expiryAlertDays" type="number" min={0} max={365} defaultValue={product?.expiryAlertDays ?? 7} />
              </Field>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Embalagens</CardTitle>
            {!readOnly && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPackagings((list) => [...list, { key: Date.now(), name: '', factor: '' }])}
                disabled={packagings.length >= 10}
              >
                <Plus aria-hidden /> Adicionar
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {packagings.length === 0 && <p className="text-sm text-muted">Sem embalagens alternativas (ex.: Caixa de 12 unidades).</p>}
            {errors?.packagings && <p className="text-xs text-status-out">{errors.packagings[0]}</p>}
            {packagings.map((p, index) => (
              <div key={p.key} className="flex items-end gap-3">
                <Field label="Nome" htmlFor={`pk-name-${p.key}`} className="flex-1">
                  <Input id={`pk-name-${p.key}`} name="packagingName" defaultValue={p.name} maxLength={40} placeholder="Caixa 12" />
                </Field>
                <Field label="Fator" htmlFor={`pk-factor-${p.key}`} className="w-32">
                  <Input id={`pk-factor-${p.key}`} name="packagingFactor" type="number" min={0.001} step="any" defaultValue={p.factor} />
                </Field>
                {!readOnly && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover embalagem ${index + 1}`}
                    onClick={() => setPackagings((list) => list.filter((x) => x.key !== p.key))}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </fieldset>

      {!readOnly && (
        <div className="flex justify-end">
          <SubmitButton size="lg">{product ? 'Guardar alterações' : 'Criar produto'}</SubmitButton>
        </div>
      )}
    </form>
  );
}
