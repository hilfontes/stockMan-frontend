import type { Paginated } from '@/types/api';

export type AdjustmentStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type AdjustmentDirection = 'OUT' | 'IN';
export type AdjustmentReason = 'BREAKAGE' | 'THEFT' | 'EXPIRED' | 'INTERNAL_CONSUMPTION' | 'GIFT_SAMPLE' | 'ERROR_CORRECTION' | 'OTHER';
export type AdjustmentTab = 'ALL' | AdjustmentStatus;
export type AdjustmentAction = 'EDIT' | 'DELETE' | 'SUBMIT' | 'APPROVE' | 'REJECT' | 'CANCEL';

export interface UserRef {
  id: string;
  name: string;
}

export interface AdjustmentPoint {
  id: string;
  code: string;
  name: string;
  active: boolean;
  businessUnitId: string;
  businessUnitCode: string;
  businessUnitName: string;
  autoApproveLimit: number;
}

export interface AdjustmentListRow {
  id: string;
  number: string | null;
  status: AdjustmentStatus;
  direction: AdjustmentDirection;
  reason: AdjustmentReason;
  reasonDescription: string | null;
  businessUnitId: string;
  createdById: string;
  stockPoint: { id: string; code: string; name: string; businessUnitName: string };
  createdBy: UserRef;
  lineCount: number;
  totalQty: number;
  totalValue: number;
  autoApproved: boolean;
  createdAt: string;
  submittedAt: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  actions: AdjustmentAction[];
}

export interface AdjustmentKpis {
  pending: { count: number; value: number };
  approvedThisMonth: { count: number; value: number };
  rejectedThisMonth: number;
}

export interface AdjustmentListResult extends Paginated<AdjustmentListRow> {
  tabs: Record<AdjustmentTab, number>;
  kpis: AdjustmentKpis;
}

export interface PointLot {
  id: string;
  stockPointId: string;
  productId: string;
  lotNumber: string;
  expiryDate: string;
  quantity: number;
  expired: boolean;
}

/** Produto pesquisado no editor, com stock e lotes no ponto. */
export interface AdjustmentCandidate {
  id: string;
  sku: string;
  name: string;
  active: boolean;
  tracksExpiry: boolean;
  costPrice: number;
  unitCode: string;
  barcodes: string[];
  packagings: { name: string; factor: number }[];
  stock: { quantity: number; reserved: number };
  available: number;
  lots: PointLot[];
}

export interface DocumentEvent {
  id: string;
  action: string;
  user: UserRef | null;
  comment: string | null;
  data: unknown;
  createdAt: string;
}

export interface AdjustmentDetailLine {
  id: string;
  lineNo: number;
  productId: string;
  lotNumber: string | null;
  expiryDate: string | null;
  quantity: number;
  unitCost: number;
  notes: string | null;
  value: number;
  expired: boolean;
  product: { id: string; sku: string; name: string; active: boolean; tracksExpiry: boolean; costPrice: number; unitCode: string };
  stock: { quantity: number; reserved: number; available: number; lotQuantity: number | null } | null;
}

export interface Shortfall {
  productId: string;
  lotNumber?: string;
  requested: number;
  available: number;
}

export interface AdjustmentDetail {
  adjustment: {
    id: string;
    organizationId: string;
    number: string | null;
    status: AdjustmentStatus;
    stockPointId: string;
    businessUnitId: string;
    direction: AdjustmentDirection;
    reason: AdjustmentReason;
    reasonDescription: string | null;
    notes: string | null;
    totalValue: number;
    autoApproved: boolean;
    createdById: string;
    createdAt: string;
    submittedAt: string | null;
    approvedAt: string | null;
    rejectedAt: string | null;
    rejectionReason: string | null;
    cancelledAt: string | null;
    users: Record<'createdBy' | 'approvedBy' | 'rejectedBy' | 'cancelledBy', UserRef | null>;
    lines: AdjustmentDetailLine[];
  };
  point: AdjustmentPoint;
  events: DocumentEvent[];
  movements: { id: string; productId: string; lotNumber: string | null; direction: AdjustmentDirection; quantity: number; balanceAfter: number; createdAt: string }[];
  totals: { lines: number; quantity: number; value: number };
  actions: AdjustmentAction[];
  approvalBlockedReason: string | null;
  willAutoApprove: boolean;
  shortfalls: Shortfall[];
}
