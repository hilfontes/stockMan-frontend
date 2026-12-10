import type { RequisitionLine, RequisitionPriority, RequisitionProductCandidate, StockSnapshot, SupplyingAvailability } from './types';

export interface RequisitionEditorLine {
  key: string;
  productId: string;
  sku: string;
  name: string;
  unitCode: string;
  packagings: { name: string; factor: number }[];
  supplying: SupplyingAvailability | null;
  requesting: StockSnapshot | null;
  /** Quantidade na embalagem escolhida (texto do campo). */
  qty: string;
  factor: number;
  notes: string;
}

export interface RequisitionEditorInitial {
  id?: string;
  requestingStockPointId: string;
  supplyingStockPointId: string;
  priority: RequisitionPriority;
  neededBy: string;
  justification: string;
  lines: RequisitionEditorLine[];
}

let keySeq = 0;
export const nextLineKey = () => `r${++keySeq}-${Math.random().toString(36).slice(2, 8)}`;

export function lineFromCandidate(c: RequisitionProductCandidate, qty = ''): RequisitionEditorLine {
  return {
    key: nextLineKey(),
    productId: c.id,
    sku: c.sku,
    name: c.name,
    unitCode: c.unitCode,
    packagings: c.packagings,
    supplying: c.supplying,
    requesting: c.requesting,
    qty,
    factor: 1,
    notes: '',
  };
}

export function lineFromDetail(l: RequisitionLine): RequisitionEditorLine {
  return {
    key: nextLineKey(),
    productId: l.productId,
    sku: l.product.sku,
    name: l.product.name,
    unitCode: l.product.unitCode,
    packagings: l.product.packagings,
    supplying: l.supplyingStock,
    requesting: l.requestingStock,
    qty: String(l.requestedQty),
    factor: 1,
    notes: l.notes ?? '',
  };
}

/** Quantidade na unidade base (quantidade × fator da embalagem). */
export function baseQty(line: Pick<RequisitionEditorLine, 'qty' | 'factor'>): number {
  const n = Number(line.qty.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * line.factor * 1000) / 1000 : 0;
}
