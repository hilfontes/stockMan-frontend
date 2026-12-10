import type { Paginated } from '@/types/api';
import type { DocumentEvent, UserRef } from '@/features/transfers/types';

export type ReceiptStatus = 'EXPECTED' | 'IN_PROGRESS' | 'PENDING_APPROVAL' | 'CONFIRMED' | 'CANCELLED' | 'VOIDED';
export type ReceiptTab = 'ALL' | 'EXPECTED' | 'IN_PROGRESS' | 'PENDING_APPROVAL' | 'CONFIRMED' | 'CANCELLED';
export type ReceiptAction = 'EDIT' | 'RECEIVE' | 'CONFIRM' | 'APPROVE' | 'CANCEL' | 'VOID';
export type SupplierDocumentType = 'DELIVERY_NOTE' | 'INVOICE' | 'INVOICE_RECEIPT';

export interface ReceiptListRow {
  id: string;
  number: string | null;
  status: ReceiptStatus;
  createdById: string;
  businessUnitId: string;
  stockPoint: { id: string; name: string; businessUnitName: string };
  supplier: { id: string; code: string; name: string };
  documentType: SupplierDocumentType | null;
  documentNumber: string | null;
  expectedDate: string | null;
  receivedDate: string | null;
  confirmedAt: string | null;
  createdAt: string;
  lineCount: number;
  totalQty: number;
  totalValue: number;
  actions: ReceiptAction[];
}

export interface ReceiptListResult extends Paginated<ReceiptListRow> {
  tabs: Record<ReceiptTab, number>;
}

export interface ReceiptLine {
  id: string;
  lineNo: number;
  productId: string;
  expectedQty: number | null;
  quantity: number;
  rejectedQty: number;
  unitCost: number;
  lotNumber: string | null;
  expiryDate: string | null;
  notes: string | null;
  product: {
    id: string;
    sku: string;
    name: string;
    active: boolean;
    tracksExpiry: boolean;
    costPrice: number;
    unitCode: string;
    packagings: { name: string; factor: number }[];
  };
  value: number;
  costVariancePct: number | null;
  warnings: { code: 'COST_VARIANCE' | 'SHORT_SHELF_LIFE'; message: string }[];
}

export interface ReceiptDetail {
  receipt: {
    id: string;
    number: string | null;
    status: ReceiptStatus;
    createdById: string;
    stockPointId: string;
    businessUnitId: string;
    supplierId: string;
    documentType: SupplierDocumentType | null;
    documentNumber: string | null;
    documentDate: string | null;
    expectedDate: string | null;
    receivedDate: string | null;
    orderNumber: string | null;
    updateCostPrice: boolean;
    notes: string | null;
    lines: ReceiptLine[];
    createdAt: string;
    approvalRequestedAt: string | null;
    confirmedAt: string | null;
    cancelledAt: string | null;
    cancellationReason: string | null;
    voidedAt: string | null;
    voidReason: string | null;
    parentReceipt: { id: string; number: string | null } | null;
    users: Record<'createdBy' | 'confirmedBy' | 'cancelledBy' | 'voidedBy', UserRef | null>;
  };
  supplier: { id: string; code: string; name: string; nif: string; status: string };
  point: {
    id: string;
    name: string;
    active: boolean;
    canReceiveFromSuppliers: boolean;
    businessUnitId: string;
    businessUnitCode: string;
    businessUnitName: string;
    costVarianceAlertPct: number;
    minShelfLifeDays: number;
  };
  events: DocumentEvent[];
  children: { id: string; number: string | null; status: ReceiptStatus }[];
  totals: { lines: number; quantity: number; rejected: number; value: number };
  duplicates: { id: string; number: string | null; status: ReceiptStatus }[];
  actions: ReceiptAction[];
  requiresApproval: boolean;
}

export interface SupplierOption {
  id: string;
  code: string;
  name: string;
  nif: string;
  status: 'ACTIVE' | 'INACTIVE';
}
