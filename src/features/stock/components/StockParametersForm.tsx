'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatQuantity } from '@/lib/utils';
import { setStockParameters } from '../actions/set-stock-parameters';
import type { ProductPointStock } from '../types';

interface StockParametersFormProps {
  productId: string;
  points: ProductPointStock[];
  defaults: { min: number; max: number | null };
}

/** UC-S02 A2 — editar mínimo/máximo por ponto; vazio herda o valor do produto. */
export function StockParametersForm({ productId, points, defaults }: StockParametersFormProps) {
  const [state, formAction] = useActionState(setStockParameters, null);

  return (
    <form action={formAction}>
      <input type="hidden" name="productId" value={productId} />
      {state && (
        <div className="px-5 pb-3">
          <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>
        </div>
      )}
      <Table>
        <THead>
          <tr>
            <TH>Ponto de Stock</TH>
            <TH className="text-right">Stock</TH>
            <TH>Mínimo</TH>
            <TH>Máximo</TH>
          </tr>
        </THead>
        <TBody>
          {points.map((p) => (
            <TR key={p.stockPointId}>
              <TD>
                <input type="hidden" name="stockPointId" value={p.stockPointId} />
                <p className="font-medium">{p.stockPointName}</p>
                <p className="text-xs text-muted">{p.businessUnitName}</p>
              </TD>
              <TD className="text-right tabular-nums">{formatQuantity(p.quantity)}</TD>
              <TD>
                <label className="sr-only" htmlFor={`min-${p.stockPointId}`}>
                  Mínimo em {p.stockPointName}
                </label>
                <Input
                  id={`min-${p.stockPointId}`}
                  name={`min-${p.stockPointId}`}
                  type="number"
                  min={0}
                  step="any"
                  defaultValue={p.minStockOverride ?? ''}
                  placeholder={`${formatQuantity(defaults.min)} (produto)`}
                  className="w-36"
                />
              </TD>
              <TD>
                <label className="sr-only" htmlFor={`max-${p.stockPointId}`}>
                  Máximo em {p.stockPointName}
                </label>
                <Input
                  id={`max-${p.stockPointId}`}
                  name={`max-${p.stockPointId}`}
                  type="number"
                  min={0}
                  step="any"
                  defaultValue={p.maxStockOverride ?? ''}
                  placeholder={defaults.max === null ? 'Sem máximo' : `${formatQuantity(defaults.max)} (produto)`}
                  className="w-36"
                />
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
      <div className="flex justify-end border-t border-border p-4">
        <SubmitButton>Guardar parâmetros</SubmitButton>
      </div>
    </form>
  );
}
