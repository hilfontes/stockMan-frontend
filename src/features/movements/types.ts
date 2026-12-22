import type { BadgeTone } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import type { Paginated } from '@/types/api';

export const MOVEMENT_TYPES = [
  'INITIAL_STOCK',
  'SUPPLIER_RECEIPT',
  'TRANSFER_SHIPMENT',
  'TRANSFER_RECEIPT',
  'TRANSFER_DISCREPANCY',
  'INVENTORY_ADJUSTMENT',
  'ADJUSTMENT',
  'SUPPLIER_RETURN',
  'RETURN_RECEIPT',
  'SALE',
  'SALE_CANCELLATION',
  'REVERSAL',
] as const;

export type MovementType = (typeof MOVEMENT_TYPES)[number];
export type MovementDirection = 'IN' | 'OUT';
export type MovementDocumentType =
  | 'TRANSFER'
  | 'SUPPLIER_RECEIPT'
  | 'INITIAL_STOCK'
  | 'INVENTORY'
  | 'ADJUSTMENT'
  | 'SUPPLIER_RETURN'
  | 'SALE';

export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  INITIAL_STOCK: 'Stock Inicial',
  SUPPLIER_RECEIPT: 'Receção de Fornecedor',
  TRANSFER_SHIPMENT: 'Expedição de Remessa',
  TRANSFER_RECEIPT: 'Receção de Remessa',
  TRANSFER_DISCREPANCY: 'Divergência de Remessa',
  INVENTORY_ADJUSTMENT: 'Ajuste de Inventário',
  ADJUSTMENT: 'Ajuste / Quebra',
  SUPPLIER_RETURN: 'Devolução a Fornecedor',
  RETURN_RECEIPT: 'Devolução Recebida',
  SALE: 'Venda',
  SALE_CANCELLATION: 'Anulação de Venda',
  REVERSAL: 'Estorno',
};

export const MOVEMENT_TYPE_TONES: Record<MovementType, BadgeTone> = {
  INITIAL_STOCK: 'neutral',
  SUPPLIER_RECEIPT: 'ok',
  TRANSFER_SHIPMENT: 'info',
  TRANSFER_RECEIPT: 'info',
  TRANSFER_DISCREPANCY: 'low',
  INVENTORY_ADJUSTMENT: 'excess',
  ADJUSTMENT: 'expiring',
  SUPPLIER_RETURN: 'watch',
  RETURN_RECEIPT: 'watch',
  SALE: 'ok',
  SALE_CANCELLATION: 'low',
  REVERSAL: 'out',
};

export function movementTypeLabel(type: string): string {
  return (MOVEMENT_TYPE_LABELS as Record<string, string | undefined>)[type] ?? type;
}

export function movementTypeTone(type: string): BadgeTone {
  return (MOVEMENT_TYPE_TONES as Record<string, BadgeTone | undefined>)[type] ?? 'neutral';
}

const DOCUMENT_BASE: Partial<Record<string, string>> = {
  TRANSFER: ROUTES.transfers,
  SUPPLIER_RECEIPT: ROUTES.receiving,
  INVENTORY: ROUTES.inventory,
  ADJUSTMENT: ROUTES.adjustments,
  SUPPLIER_RETURN: ROUTES.returns,
  SALE: ROUTES.sales,
};

/**
 * Link para o documento de origem do movimento (o stock inicial não tem página própria).
 * Os consumos simulados do seed antigo usam documentType ADJUSTMENT com número "AJ-…" e sem documento real.
 */
export function movementDocumentHref(documentType: string, documentId: string | null, documentNumber?: string | null): string | null {
  const base = DOCUMENT_BASE[documentType];
  if (!documentId || !base) return null;
  if (documentType === 'ADJUSTMENT' && !documentNumber?.startsWith('AJS-')) return null;
  return `${base}/${documentId}`;
}

export interface MovementRow {
  id: string;
  createdAt: string;
  stockPointId: string;
  stockPointName: string;
  businessUnitName: string;
  productId: string;
  sku: string;
  productName: string;
  unitCode: string;
  lotNumber: string | null;
  expiryDate: string | null;
  type: MovementType;
  direction: MovementDirection;
  quantity: number;
  balanceAfter: number;
  unitCost: number | null;
  value: number | null;
  documentType: MovementDocumentType;
  documentId: string | null;
  documentNumber: string | null;
  userId: string | null;
  userName: string | null;
  notes: string | null;
}

export interface KardexSummary {
  openingBalance: number;
  totalIn: number;
  totalOut: number;
  closingBalance: number;
  currentBalance: number;
}

export interface MovementListResult extends Paginated<MovementRow> {
  period: { from: string; to: string };
  /** Presente apenas quando filtrado por um produto e um ponto de stock (UC-S10 4). */
  kardex: KardexSummary | null;
}
