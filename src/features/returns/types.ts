import type { Paginated } from '@/types/api';

export type SupplierReturnStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'SHIPPED' | 'REJECTED' | 'CANCELLED';
export type SupplierReturnReason = 'DEFECT' | 'EXPIRY' | 'EXCESS' | 'SUPPLY_ERROR' | 'OTHER';
export type SupplierReturnResolution = 'CREDIT_NOTE' | 'REPLACEMENT' | 'NO_COMPENSATION';
export type SupplierReturnTab = 'ALL' | 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'SHIPPED' | 'CANCELLED';
export type SupplierReturnAction = 'EDIT' | 'SUBMIT' | 'APPROVE' | 'REJECT' | 'SHIP' | 'CANCEL' | 'RESOLVE' | 'PRINT';
export type TransferReturnReason = 'DAMAGED' | 'WRONG_SHIPMENT' | 'REFUSED' | 'OTHER';

export interface UserRef {
  id: string;
  name: string;
}

export interface ReturnProduct {
  id: string;
  sku: string;
  name: string;
  active: boolean;
  tracksExpiry: boolean;
  costPrice: number;
  unitCode: string;
}

export interface SupplierReturnListRow {
  id: string;
  number: string | null;
  status: SupplierReturnStatus;
  reason: SupplierReturnReason;
  resolution: SupplierReturnResolution | null;
  createdById: string;
  businessUnitId: string;
  stockPoint: { id: string; name: string; businessUnitName: string };
  supplier: { id: string; code: string; name: string };
  receipt: { id: string; number: string | null } | null;
  createdBy: UserRef;
  createdAt: string;
  submittedAt: string | null;
  shippedAt: string | null;
  lineCount: number;
  totalQty: number;
  totalValue: number;
  actions: SupplierReturnAction[];
}

export interface SupplierReturnKpis {
  drafts: number;
  toApprove: number;
  toShip: number;
  awaitingResolution: number;
  shippedThisMonth: number;
  valueThisMonth: number;
}

export interface SupplierReturnListResult extends Paginated<SupplierReturnListRow> {
  tabs: Record<SupplierReturnTab, number>;
  kpis: SupplierReturnKpis;
}

export interface ReturnPoint {
  id: string;
  code: string;
  name: string;
  active: boolean;
  address: string | null;
  phone: string | null;
  businessUnitId: string;
  businessUnitCode: string;
  businessUnitName: string;
  businessUnitNif: string | null;
  businessUnitAddress: string | null;
  currency: string;
  returnApprovalLimit: number;
  returnAutoApproveTransfers: boolean;
}

export interface ReturnSupplier {
  id: string;
  code: string;
  name: string;
  nif: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  contactName: string | null;
  active: boolean;
}

export interface ReturnLine {
  id: string;
  lineNo: number;
  productId: string;
  receiptLineId: string | null;
  lotNumber: string | null;
  expiryDate: string | null;
  quantity: number;
  unitCost: number;
  notes: string | null;
  value: number;
  product: ReturnProduct;
  receivedQty: number | null;
  returnableQty: number | null;
  stock: { available: number; lotQuantity: number | null };
}

export interface DocumentEvent {
  id: string;
  action: string;
  user: UserRef | null;
  comment: string | null;
  data: unknown;
  createdAt: string;
}

export interface StockIssue {
  productId: string;
  lotNumber: string | null;
  requested: number;
  available: number;
}

export interface SupplierReturnDetail {
  ret: {
    id: string;
    number: string | null;
    status: SupplierReturnStatus;
    reason: SupplierReturnReason;
    notes: string | null;
    stockPointId: string;
    supplierId: string;
    receiptId: string | null;
    totalValue: number;
    createdById: string;
    printCount: number;
    createdAt: string;
    submittedAt: string | null;
    approvedAt: string | null;
    rejectedAt: string | null;
    rejectionReason: string | null;
    shippedAt: string | null;
    cancelledAt: string | null;
    cancellationReason: string | null;
    resolution: SupplierReturnResolution | null;
    resolutionNote: string | null;
    resolvedAt: string | null;
    users: Record<'createdBy' | 'approvedBy' | 'rejectedBy' | 'shippedBy' | 'cancelledBy' | 'resolvedBy', UserRef | null>;
    lines: ReturnLine[];
  };
  supplier: ReturnSupplier;
  point: ReturnPoint;
  receipt: { id: string; number: string | null; documentType: string | null; documentNumber: string | null; receivedDate: string | null } | null;
  events: DocumentEvent[];
  totals: { lines: number; quantity: number; value: number };
  approvalLimit: number;
  requiresApproval: boolean;
  stockIssues: StockIssue[];
  actions: SupplierReturnAction[];
}

export interface ReceiptReturnSource {
  receipt: { id: string; number: string | null; supplierId: string; stockPointId: string; documentType: string | null; documentNumber: string | null; receivedDate: string | null };
  lines: {
    receiptLineId: string;
    lineNo: number;
    product: ReturnProduct;
    lotNumber: string | null;
    expiryDate: string | null;
    unitCost: number;
    receivedQty: number;
    returnedQty: number;
    returnableQty: number;
    stock: { available: number; lotQuantity: number | null };
  }[];
}

export interface StockLotOption {
  lotNumber: string;
  expiryDate: string;
  quantity: number;
}

export interface ReturnStockOption {
  product: ReturnProduct;
  available: number;
  quantity: number;
  reserved: number;
  lots: StockLotOption[];
}

export interface ReturnStockResult {
  point: { id: string; name: string; businessUnitName: string; currency: string; approvalLimit: number };
  products: ReturnStockOption[];
}

export interface TransferReturnSource {
  transfer: {
    id: string;
    number: string | null;
    status: string;
    type: string;
    receivedAt: string | null;
    returning: { id: string; code: string; name: string; businessUnitId: string; businessUnitName: string };
    receiving: { id: string; code: string; name: string; businessUnitId: string; businessUnitName: string };
  };
  autoApproveReasons: TransferReturnReason[];
  lines: {
    product: ReturnProduct;
    lotNumber: string | null;
    expiryDate: string | null;
    unitCost: number | null;
    receivedQty: number;
    alreadyReturned: number;
    returnableQty: number;
    available: number;
  }[];
  previousReturns: { id: string; number: string | null; status: string; returnReason: TransferReturnReason | null }[];
}
