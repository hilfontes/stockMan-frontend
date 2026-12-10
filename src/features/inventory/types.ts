import type { Paginated } from '@/types/api';

export type InventoryStatus = 'DRAFT' | 'COUNTING' | 'REVIEW' | 'PENDING_APPROVAL' | 'REGULARIZED' | 'CANCELLED';
export type InventoryType = 'TOTAL' | 'CATEGORY' | 'LIST' | 'CYCLIC';
export type UncountedPolicy = 'KEEP_SYSTEM' | 'ZERO';
export type InventoryTab = 'ALL' | InventoryStatus;

export type InventoryAction =
  | 'EDIT'
  | 'START'
  | 'COUNT'
  | 'ADD_LINE'
  | 'CLOSE_COUNT'
  | 'RECOUNT'
  | 'REGULARIZE'
  | 'APPROVE'
  | 'RETURN'
  | 'CANCEL';

export interface UserRef {
  id: string;
  name: string;
}

export interface InventoryListRow {
  id: string;
  number: string | null;
  status: InventoryStatus;
  type: InventoryType;
  description: string | null;
  plannedDate: string | null;
  createdAt: string;
  regularizedAt: string | null;
  businessUnitId: string;
  blindCount: boolean;
  blockMovements: boolean;
  stockPoint: { id: string; code: string; name: string; businessUnitName: string };
  lineCount: number;
  countedCount: number;
  differenceValue: number | null;
}

export interface InventoryKpis {
  open: number;
  counting: number;
  pendingApproval: number;
  regularizedThisMonth: number;
}

export interface InventoryListResult extends Paginated<InventoryListRow> {
  tabs: Record<InventoryTab, number>;
  kpis: InventoryKpis;
}

export interface InventoryPoint {
  id: string;
  code: string;
  name: string;
  active: boolean;
  businessUnitId: string;
  businessUnitCode: string;
  businessUnitName: string;
  currency: string;
  approvalLimit: number;
  tolerancePct: number;
}

export interface InventoryLineProduct {
  id: string;
  sku: string;
  name: string;
  unitCode: string;
  tracksExpiry: boolean;
  categoryName: string;
  barcodes: string[];
}

export interface InventoryLine {
  id: string;
  lineNo: number;
  product: InventoryLineProduct;
  lotNumber: string | null;
  expiryDate: string | null;
  /** null na contagem às cegas (operador) ou antes de iniciar a contagem. */
  systemQty: number | null;
  countedQty: number | null;
  countedBy: UserRef | null;
  countedAt: string | null;
  recount: boolean;
  recountNo: number;
  unexpected: boolean;
  unitCost: number | null;
  reason: string | null;
  adjustedQty: number | null;
  diffQty: number | null;
  diffValue: number | null;
  diffPct: number | null;
  flagged: boolean;
  editable: boolean;
}

export interface ReconciliationTotals {
  lines: number;
  withDifference: number;
  flagged: number;
  positiveValue: number;
  negativeValue: number;
  netValue: number;
  absValue: number;
}

export interface InventoryEvent {
  id: string;
  action: string;
  user: UserRef | null;
  comment: string | null;
  data: unknown;
  createdAt: string;
}

export interface InventoryHeader {
  id: string;
  number: string | null;
  status: InventoryStatus;
  type: InventoryType;
  stockPointId: string;
  businessUnitId: string;
  description: string | null;
  plannedDate: string | null;
  blindCount: boolean;
  blockMovements: boolean;
  categoryIds: string[];
  cyclicCount: number | null;
  uncountedPolicy: UncountedPolicy | null;
  createdById: string;
  counterIds: string[];
  approvalComment: string | null;
  cancellationReason: string | null;
  differenceValue: number | null;
  createdAt: string;
  startedAt: string | null;
  countClosedAt: string | null;
  approvalRequestedAt: string | null;
  approvedAt: string | null;
  regularizedAt: string | null;
  cancelledAt: string | null;
  users: Record<
    'createdBy' | 'startedBy' | 'countClosedBy' | 'approvalRequestedBy' | 'approvedBy' | 'regularizedBy' | 'cancelledBy',
    UserRef | null
  >;
}

export interface InventoryDetail {
  inventory: InventoryHeader;
  point: InventoryPoint;
  counters: UserRef[];
  categories: { id: string; name: string }[];
  events: InventoryEvent[];
  lines: InventoryLine[];
  totals: {
    lines: number;
    counted: number;
    uncounted: number;
    recount: number;
    reconciliation: ReconciliationTotals | null;
  };
  systemVisible: boolean;
  recountMode: boolean;
  requiresApproval: boolean;
  approvalBlockedReason: string | null;
  actions: InventoryAction[];
}

export interface CounterOption {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface InventoryProductOption {
  id: string;
  sku: string;
  name: string;
  unitCode: string;
  tracksExpiry: boolean;
}

/** Valores iniciais do formulário de criação/edição. */
export interface InventoryEditorInitial {
  id?: string;
  stockPointId: string;
  type: InventoryType;
  plannedDate: string;
  description: string;
  blindCount: boolean;
  blockMovements: boolean;
  categoryIds: string[];
  products: InventoryProductOption[];
  cyclicCount: string;
  counterIds: string[];
}
