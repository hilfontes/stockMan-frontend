import type { AdjustmentCandidate, AdjustmentDirection, AdjustmentReason, PointLot } from './types';

export interface EditorLine {
  key: string;
  productId: string;
  sku: string;
  name: string;
  unitCode: string;
  tracksExpiry: boolean;
  costPrice: number;
  /** Disponível no ponto (físico − reservado); null = ainda não carregado. */
  available: number | null;
  reserved: number;
  /** Lotes do produto com stock no ponto. */
  lots: PointLot[];
  qty: string;
  lotNumber: string;
  /** Validade (AAAA-MM-DD) — só nas entradas em lote novo. */
  expiryDate: string;
  notes: string;
}

export interface EditorInitial {
  id?: string;
  stockPointId: string;
  direction: AdjustmentDirection;
  reason: AdjustmentReason | '';
  reasonDescription: string;
  notes: string;
  lines: EditorLine[];
}

let keySeq = 0;
export const nextLineKey = () => `a${++keySeq}-${Math.random().toString(36).slice(2, 8)}`;

/** Lote sugerido ao adicionar um produto: expirado primeiro quando o motivo é "Produto Expirado". */
export function suggestedLot(lots: PointLot[], reason: AdjustmentReason | ''): PointLot | undefined {
  if (reason === 'EXPIRED') return lots.find((l) => l.expired) ?? lots[0];
  return lots.find((l) => !l.expired) ?? lots[0];
}

export function lineFromCandidate(c: AdjustmentCandidate, init: { qty?: string; lotNumber?: string; expiryDate?: string; notes?: string } = {}): EditorLine {
  return {
    key: nextLineKey(),
    productId: c.id,
    sku: c.sku,
    name: c.name,
    unitCode: c.unitCode,
    tracksExpiry: c.tracksExpiry,
    costPrice: c.costPrice,
    available: c.available,
    reserved: c.stock.reserved,
    lots: c.lots,
    qty: init.qty ?? '',
    lotNumber: init.lotNumber ?? '',
    expiryDate: init.expiryDate ?? '',
    notes: init.notes ?? '',
  };
}

export function parseQty(value: string): number {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 1000) / 1000 : 0;
}

export interface LineIssue {
  /** blocking = impede guardar; stock = impede submeter (saída acima do disponível). */
  kind: 'blocking' | 'stock';
  text: string;
}

/** UC-S09 3–4 — validação no cliente (a API volta a validar). */
export function lineIssues(line: EditorLine, all: EditorLine[], direction: AdjustmentDirection): LineIssue[] {
  const issues: LineIssue[] = [];
  const qty = parseQty(line.qty);
  if (qty <= 0) issues.push({ kind: 'blocking', text: 'Indique uma quantidade maior que zero' });
  const lot = line.lots.find((l) => l.lotNumber === line.lotNumber.trim());
  if (line.tracksExpiry) {
    if (!line.lotNumber.trim()) issues.push({ kind: 'blocking', text: direction === 'OUT' ? 'Escolha o lote' : 'Indique o lote' });
    else if (direction === 'OUT' && !lot) issues.push({ kind: 'blocking', text: 'Lote sem stock neste ponto' });
    else if (direction === 'IN' && !lot && !line.expiryDate) issues.push({ kind: 'blocking', text: 'Indique a validade do lote novo' });
  }
  if (direction === 'OUT' && qty > 0) {
    const productTotal = all.filter((l) => l.productId === line.productId).reduce((s, l) => s + parseQty(l.qty), 0);
    if (line.available !== null && productTotal > line.available + 1e-9) {
      issues.push({ kind: 'stock', text: `Excede o disponível no ponto (${line.available} ${line.unitCode})` });
    }
    if (lot) {
      const lotTotal = all.filter((l) => l.productId === line.productId && l.lotNumber.trim() === lot.lotNumber).reduce((s, l) => s + parseQty(l.qty), 0);
      if (lotTotal > lot.quantity + 1e-9) issues.push({ kind: 'stock', text: `Excede a quantidade do lote (${lot.quantity} ${line.unitCode})` });
    }
  }
  return issues;
}
