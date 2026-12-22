'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Checkbox, Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { saveBusinessUnit } from '../actions/admin-actions';
import type { BusinessUnit } from '../types';

export interface BusinessUnitFormClientProps {
  unit?: BusinessUnit;
  readOnly?: boolean;
  /** Administrador da UN: só os contactos são editáveis. */
  contactOnly?: boolean;
  notice?: string;
}

/** UC-S01 — Dados da UN e regras de Remessas e Receção. */
export function BusinessUnitFormClient({ unit, readOnly = false, contactOnly = false, notice }: BusinessUnitFormClientProps) {
  const [state, formAction] = useActionState(saveBusinessUnit, null);
  const e = state && !state.ok ? state.fieldErrors : undefined;
  const locked = readOnly || contactOnly;

  return (
    <form action={formAction} className="space-y-4">
      {notice && !state && <Alert tone="success">{notice}</Alert>}
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}
      {contactOnly && !readOnly && <Alert>Como Administrador da UN pode alterar apenas os contactos. As restantes definições são geridas pelo Super Admin.</Alert>}
      {unit && <input type="hidden" name="id" value={unit.id} />}

      <fieldset disabled={readOnly} className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Dados da Unidade de Negócio</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Código" htmlFor="code" required error={e?.code} hint="Usado na numeração dos documentos">
              <Input id="code" name="code" defaultValue={unit?.code} required maxLength={10} disabled={locked} className="uppercase" />
            </Field>
            <Field label="Nome" htmlFor="name" required error={e?.name}>
              <Input id="name" name="name" defaultValue={unit?.name} required maxLength={150} disabled={locked} />
            </Field>
            <Field label="NIF" htmlFor="nif" error={e?.nif}>
              <Input id="nif" name="nif" defaultValue={unit?.nif ?? ''} maxLength={30} disabled={locked} />
            </Field>
            <Field label="Moeda" htmlFor="currency" error={e?.currency}>
              <Input id="currency" name="currency" defaultValue={unit?.currency ?? 'AOA'} maxLength={3} disabled={locked} className="uppercase" />
            </Field>
            <Field label="Morada" htmlFor="address" error={e?.address} className="md:col-span-2">
              <Input id="address" name="address" defaultValue={unit?.address ?? ''} maxLength={250} />
            </Field>
            <Field label="Província" htmlFor="province" error={e?.province}>
              <Input id="province" name="province" defaultValue={unit?.province ?? ''} maxLength={80} />
            </Field>
            <Field label="Município" htmlFor="municipality" error={e?.municipality}>
              <Input id="municipality" name="municipality" defaultValue={unit?.municipality ?? ''} maxLength={80} />
            </Field>
            <Field label="Telefone" htmlFor="phone" error={e?.phone}>
              <Input id="phone" name="phone" type="tel" defaultValue={unit?.phone ?? ''} maxLength={30} />
            </Field>
            <Field label="Email" htmlFor="email" error={e?.email}>
              <Input id="email" name="email" type="email" defaultValue={unit?.email ?? ''} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Requisições, Remessas e Receção</CardTitle>
              <p className="mt-1 text-sm text-muted">Regras aplicadas às requisições, às remessas internas e às receções de fornecedor desta UN.</p>
            </div>
          </CardHeader>
          <CardContent>
            <fieldset disabled={locked} className="grid gap-4 md:grid-cols-3">
              <legend className="sr-only">Requisições, Remessas e Receção</legend>
              <div className="space-y-3 md:col-span-3">
                <label className="flex items-start gap-2 text-sm">
                  <Checkbox
                    name="requiresInternalTransferApproval"
                    defaultChecked={unit?.requiresInternalTransferApproval ?? true}
                    className="mt-0.5"
                  />
                  Remessas internas exigem aprovação
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <Checkbox name="allowSelfApproval" defaultChecked={unit?.allowSelfApproval ?? false} className="mt-0.5" />
                  Permitir que o criador aprove a própria remessa
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <Checkbox name="blindReceiving" defaultChecked={unit?.blindReceiving ?? false} className="mt-0.5" aria-describedby="blindReceiving-hint" />
                  <span>
                    Receção às cegas
                    <span id="blindReceiving-hint" className="block text-xs text-muted">
                      A quantidade expedida fica oculta na conferência.
                    </span>
                  </span>
                </label>
                <div role="group" aria-labelledby="stockVisible-title" aria-describedby="stockVisible-hint" className="space-y-2 pt-1">
                  <p id="stockVisible-title" className="text-sm font-medium">
                    Nas requisições, mostrar a quantidade em stock do armazém a:
                  </p>
                  <label className="flex items-start gap-2 text-sm">
                    <Checkbox name="requisitionStockVisible" defaultChecked={unit?.requisitionStockVisible ?? false} className="mt-0.5" />
                    Gestor da loja
                  </label>
                  <label className="flex items-start gap-2 text-sm">
                    <Checkbox name="requisitionStockVisibleToOperators" defaultChecked={unit?.requisitionStockVisibleToOperators ?? false} className="mt-0.5" />
                    Operador da loja
                  </label>
                  <p id="stockVisible-hint" className="text-xs text-muted">
                    Desligado, o perfil vê apenas Disponível ou Indisponível. O Super Admin vê sempre a quantidade.
                  </p>
                </div>
              </div>
              <Field label="Variação de custo que exige aprovação (%)" htmlFor="costVarianceAlertPct" error={e?.costVarianceAlertPct} hint="Entre 0 e 1000">
                <Input
                  id="costVarianceAlertPct"
                  name="costVarianceAlertPct"
                  type="number"
                  min={0}
                  max={1000}
                  step={1}
                  defaultValue={unit?.costVarianceAlertPct ?? 10}
                />
              </Field>
              <Field label="Validade mínima aceitável na receção (dias)" htmlFor="minShelfLifeDays" error={e?.minShelfLifeDays} hint="Entre 0 e 3650">
                <Input id="minShelfLifeDays" name="minShelfLifeDays" type="number" min={0} max={3650} step={1} defaultValue={unit?.minShelfLifeDays ?? 30} />
              </Field>
              <Field label="Alerta de remessa em trânsito (dias)" htmlFor="transitAlertDays" error={e?.transitAlertDays} hint="Entre 1 e 365">
                <Input id="transitAlertDays" name="transitAlertDays" type="number" min={1} max={365} step={1} defaultValue={unit?.transitAlertDays ?? 3} />
              </Field>
            </fieldset>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Inventário, Ajustes e Devoluções</CardTitle>
              <p className="mt-1 text-sm text-muted">Limites de aprovação em {unit?.currency ?? 'AOA'}. Acima do limite, o documento aguarda aprovação do Administrador da UN.</p>
            </div>
          </CardHeader>
          <CardContent>
            <fieldset disabled={locked} className="grid gap-4 md:grid-cols-3">
              <legend className="sr-only">Inventário, Ajustes e Devoluções</legend>
              <Field
                label="Aprovação automática de ajustes até"
                htmlFor="adjustmentAutoApproveLimit"
                error={e?.adjustmentAutoApproveLimit}
                hint="0 = todos os ajustes exigem aprovação"
              >
                <Input id="adjustmentAutoApproveLimit" name="adjustmentAutoApproveLimit" type="number" min={0} step="0.01" defaultValue={unit?.adjustmentAutoApproveLimit ?? 0} />
              </Field>
              <Field label="Regularização de inventário exige aprovação acima de" htmlFor="inventoryApprovalLimit" error={e?.inventoryApprovalLimit} hint="Valor total das diferenças">
                <Input id="inventoryApprovalLimit" name="inventoryApprovalLimit" type="number" min={0} step="0.01" defaultValue={unit?.inventoryApprovalLimit ?? 100000} />
              </Field>
              <Field label="Tolerância de diferenças de inventário (%)" htmlFor="inventoryTolerancePct" error={e?.inventoryTolerancePct} hint="Diferenças acima são destacadas">
                <Input id="inventoryTolerancePct" name="inventoryTolerancePct" type="number" min={0} max={100} step={1} defaultValue={unit?.inventoryTolerancePct ?? 5} />
              </Field>
              <Field label="Devolução a fornecedor exige aprovação acima de" htmlFor="returnApprovalLimit" error={e?.returnApprovalLimit}>
                <Input id="returnApprovalLimit" name="returnApprovalLimit" type="number" min={0} step="0.01" defaultValue={unit?.returnApprovalLimit ?? 100000} />
              </Field>
              <label className="flex items-start gap-2 self-end pb-2 text-sm md:col-span-2">
                <Checkbox name="returnAutoApproveTransfers" defaultChecked={unit?.returnAutoApproveTransfers ?? true} className="mt-0.5" />
                Retornos à origem por produto danificado ou enviado por engano dispensam aprovação
              </label>
            </fieldset>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Vendas</CardTitle>
              <p className="mt-1 text-sm text-muted">IVA usado nas vendas dos pontos desta UN. Um produto com taxa de IVA própria usa a sua.</p>
            </div>
          </CardHeader>
          <CardContent>
            <fieldset disabled={locked} className="grid gap-4 md:grid-cols-3">
              <legend className="sr-only">Vendas</legend>
              <Field label="IVA por omissão (%)" htmlFor="saleTaxRate" error={e?.saleTaxRate} hint="Entre 0 e 100">
                <Input id="saleTaxRate" name="saleTaxRate" type="number" min={0} max={100} step="0.01" defaultValue={unit?.saleTaxRate ?? 14} />
              </Field>
              <label className="flex items-start gap-2 self-end pb-2 text-sm md:col-span-2">
                <Checkbox name="salePricesIncludeTax" defaultChecked={unit?.salePricesIncludeTax ?? true} className="mt-0.5" />
                Os preços de venda dos produtos já incluem o IVA
              </label>
            </fieldset>
          </CardContent>
        </Card>
      </fieldset>

      {!readOnly && (
        <div className="flex justify-end">
          <SubmitButton>{unit ? (contactOnly ? 'Guardar contactos' : 'Guardar alterações') : 'Criar Unidade de Negócio'}</SubmitButton>
        </div>
      )}
    </form>
  );
}
