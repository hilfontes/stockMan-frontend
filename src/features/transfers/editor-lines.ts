import type { ProductCandidate, StockSnapshot, TransferLine, TransferPriority } from './types';

export interface EditorLine {
  key: string;
  productId: string;
  sku: string;
  name: string;
  unitCode: string;
  tracksExpiry: boolean;
  costPrice: number;
  packagings: { name: string; factor: number }[];
  available: number | null;
  origin: StockSnapshot | null;
  destination: StockSnapshot | null;
  /** Quantidade na embalagem escolhida (texto do campo). */
  qty: string;
  factor: number;
  lotNumber: string;
  notes: string;
}

export interface EditorInitial {
  id?: string;
  originStockPointId: string;
  destinationStockPointId: string;
  priority: TransferPriority;
  expectedShipDate: string;
  expectedArrivalDate: string;
  notes: string;
  lines: EditorLine[];
}

let keySeq = 0;
export const nextLineKey = () => `l${++keySeq}-${Math.random().toString(36).slice(2, 8)}`;

export function lineFromCandidate(c: ProductCandidate, qty = ''): EditorLine {
  return {
    key: nextLineKey(),
    productId: c.id,
    sku: c.sku,
    name: c.name,
    unitCode: c.unitCode,
    tracksExpiry: c.tracksExpiry,
    costPrice: c.costPrice,
    packagings: c.packagings,
    available: c.available,
    origin: c.origin,
    destination: c.destination,
    qty,
    factor: 1,
    lotNumber: '',
    notes: '',
  };
}

export function lineFromDetail(l: TransferLine): EditorLine {
  return {
    key: nextLineKey(),
    productId: l.productId,
    sku: l.product.sku,
    name: l.product.name,
    unitCode: l.product.unitCode,
    tracksExpiry: l.product.tracksExpiry,
    costPrice: l.product.costPrice,
    packagings: l.product.packagings,
    available: l.originStock?.available ?? null,
    origin: l.originStock,
    destination: l.destinationStock,
    qty: String(l.requestedQty),
    factor: 1,
    lotNumber: l.lotNumber ?? '',
    notes: l.notes ?? '',
  };
}
