import { DOCUMENT_TYPE_LABEL } from '@/features/receipts/labels';
import type { SupplierDocumentType } from '@/features/receipts/types';
import type { ReceiptReturnSource, ReturnProduct, ReturnStockOption, StockLotOption, SupplierReturnReason } from './types';

/** Linha do formulário de devolução a fornecedor (UC-T10 3). */
export interface ReturnEditorLine {
  key: string;
  product: ReturnProduct;
  receiptLineId: string | null;
  lotNumber: string;
  quantity: string;
  notes: string;
  unitCost: number;
  /** Disponível no ponto (físico − reservado). */
  available: number;
  /** Lotes com stock no ponto (modo livre) ou o lote recebido (modo receção). */
  lots: StockLotOption[];
  /** Modo receção: recebido, já devolvido noutras devoluções e máximo devolvível. */
  received: number | null;
  returned: number | null;
  returnable: number | null;
  expiryDate: string | null;
}

export interface ReturnEditorReceipt {
  id: string;
  number: string | null;
  documentLabel: string | null;
  receivedDate: string | null;
}

export interface ReturnEditorInitial {
  id?: string;
  stockPointId: string;
  supplierId: string;
  reason: SupplierReturnReason | '';
  notes: string;
  receipt: ReturnEditorReceipt | null;
  lines: ReturnEditorLine[];
  approvalLimit: number | null;
}

/** Linha a partir do stock no ponto (modo livre; sugere o lote que expira primeiro). */
export function lineFromStock(option: ReturnStockOption, current?: Partial<ReturnEditorLine>): ReturnEditorLine {
  const keepLot = !!current?.lotNumber && option.lots.some((l) => l.lotNumber === current.lotNumber);
  const lotNumber = option.product.tracksExpiry ? (keepLot ? current!.lotNumber! : (option.lots[0]?.lotNumber ?? '')) : '';
  return {
    key: current?.key ?? `${option.product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    product: option.product,
    receiptLineId: null,
    lotNumber,
    quantity: current?.quantity ?? '',
    notes: current?.notes ?? '',
    unitCost: option.product.costPrice,
    available: option.available,
    lots: option.lots,
    received: null,
    returned: null,
    returnable: null,
    expiryDate: option.lots.find((l) => l.lotNumber === lotNumber)?.expiryDate ?? null,
  };
}

/** Passo 2 — uma linha por linha da receção original (quantidade a preencher). */
export function linesFromReceipt(
  source: ReceiptReturnSource,
  existing: Map<string, { quantity: number; notes: string | null }> = new Map(),
): ReturnEditorLine[] {
  return source.lines.map((l) => {
    const current = existing.get(l.receiptLineId);
    return {
      key: l.receiptLineId,
      product: l.product,
      receiptLineId: l.receiptLineId,
      lotNumber: l.lotNumber ?? '',
      quantity: current ? String(current.quantity) : '',
      notes: current?.notes ?? '',
      unitCost: l.unitCost,
      available: l.stock.available,
      lots: l.lotNumber && l.expiryDate ? [{ lotNumber: l.lotNumber, expiryDate: l.expiryDate, quantity: l.stock.lotQuantity ?? 0 }] : [],
      received: l.receivedQty,
      returned: l.returnedQty,
      returnable: l.returnableQty,
      expiryDate: l.expiryDate,
    };
  });
}

export function receiptHeader(source: ReceiptReturnSource): ReturnEditorReceipt {
  const r = source.receipt;
  const type = r.documentType ? DOCUMENT_TYPE_LABEL[r.documentType as SupplierDocumentType] : null;
  return {
    id: r.id,
    number: r.number,
    documentLabel: [type, r.documentNumber].filter(Boolean).join(' ') || null,
    receivedDate: r.receivedDate,
  };
}
