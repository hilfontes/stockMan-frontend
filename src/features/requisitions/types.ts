import type { TransferStatus, TransferType } from '@/features/transfers/types';
import type { Paginated } from '@/types/api';

export type RequisitionStatus = 'DRAFT' | 'SUBMITTED' | 'IN_ANALYSIS' | 'FULFILLED' | 'PARTIALLY_FULFILLED' | 'REFUSED' | 'CANCELLED';
export type RequisitionTab = 'MINE' | 'TO_FULFIL' | 'ALL';
export type RequisitionKpi = 'TO_FULFIL' | 'AWAITING' | 'DRAFTS' | 'URGENT';
export type RequisitionPriority = 'NORMAL' | 'URGENT';

export type RequisitionAction =
  | 'EDIT'
  | 'DELETE'
  | 'SUBMIT'
  | 'CANCEL'
  | 'START_ANALYSIS'
  | 'FULFIL'
  | 'REFUSE'
  | 'CLOSE_BALANCE'
  | 'REDIRECT'
  | 'DUPLICATE';

export interface UserRef {
  id: string;
  name: string;
}

export interface RequisitionPointRef {
  id: string;
  code: string;
  name: string;
  businessUnitId: string;
  businessUnitCode: string;
  businessUnitName: string;
}

export interface RequisitionPointOption extends RequisitionPointRef {
  accessible: boolean;
  /** Vê as quantidades em stock deste ponto ao requisitar. */
  stockVisible: boolean;
}

export interface RequisitionPoints {
  requesting: RequisitionPointOption[];
  supplying: RequisitionPointOption[];
}

export interface RequisitionListRow {
  id: string;
  number: string | null;
  status: RequisitionStatus;
  priority: RequisitionPriority;
  balanceOpen: boolean;
  createdAt: string;
  submittedAt: string | null;
  neededBy: string | null;
  requesting: RequisitionPointRef;
  supplying: RequisitionPointRef;
  createdBy: UserRef | null;
  lineCount: number;
  requestedQty: number;
  fulfilledQty: number;
  closedQty: number;
  remainingQty: number;
  transferCount: number;
  interUnit: boolean;
  side: 'REQUESTING' | 'SUPPLYING' | 'BOTH';
  actions: RequisitionAction[];
}

export interface RequisitionKpis {
  toFulfil: number;
  awaiting: number;
  drafts: number;
  urgent: number;
}

export interface RequisitionListResult extends Paginated<RequisitionListRow> {
  statusCounts: Record<RequisitionStatus | 'ALL', number>;
  kpis: RequisitionKpis;
}

export interface StockSnapshot {
  quantity: number;
  reserved: number;
  minStock: number;
  maxStock: number | null;
}

/** Disponibilidade no ponto fornecedor: detalhada com acesso ao ponto ou se a UN o permitir (UC-T09 2.2). */
export type SupplyingAvailability =
  | { detailed: true; quantity: number; reserved: number; available: number; inStock: boolean }
  | { detailed: false; quantity: null; reserved: null; available: null; inStock: boolean };

export interface RequisitionProductCandidate {
  id: string;
  sku: string;
  name: string;
  unitCode: string;
  barcodes: string[];
  packagings: { name: string; factor: number }[];
  supplying: SupplyingAvailability;
  requesting: StockSnapshot | null;
}

export interface PointDetail extends RequisitionPointRef {
  active: boolean;
  canSendTransfers: boolean;
  canReceiveTransfers: boolean;
  businessUnitActive: boolean;
}

export interface RequisitionLine {
  id: string;
  lineNo: number;
  productId: string;
  requestedQty: number;
  fulfilledQty: number;
  closedQty: number;
  notes: string | null;
  remaining: number;
  product: { id: string; sku: string; name: string; unitCode: string; categoryName: string; costPrice: number; packagings: { name: string; factor: number }[] };
  supplyingStock: SupplyingAvailability;
  requestingStock: StockSnapshot | null;
  suggestedQty: number | null;
}

export interface RequisitionEvent {
  id: string;
  action: string;
  user: UserRef | null;
  comment: string | null;
  data: unknown;
  createdAt: string;
}

export interface RequisitionDetail {
  header: {
    id: string;
    number: string | null;
    status: RequisitionStatus;
    priority: RequisitionPriority;
    balanceOpen: boolean;
    createdById: string;
    requestingStockPointId: string;
    supplyingStockPointId: string;
    requestingBusinessUnitId: string;
    supplyingBusinessUnitId: string;
    neededBy: string | null;
    justification: string | null;
    createdAt: string;
    submittedAt: string | null;
    analysisAt: string | null;
    refusedAt: string | null;
    refusalReason: string | null;
    cancelledAt: string | null;
    cancellationReason: string | null;
    closedAt: string | null;
    users: Record<'createdBy' | 'analysisBy' | 'refusedBy' | 'cancelledBy', UserRef | null>;
  };
  requesting: PointDetail;
  supplying: PointDetail;
  lines: RequisitionLine[];
  transfers: { id: string; number: string | null; status: TransferStatus; type: TransferType; createdAt: string; shippedAt: string | null; receivedAt: string | null; totalQty: number }[];
  parent: { id: string; number: string | null } | null;
  children: { id: string; number: string | null; status: RequisitionStatus; supplyingName: string }[];
  events: RequisitionEvent[];
  totals: { lines: number; requested: number; fulfilled: number; closed: number; remaining: number };
  interUnit: boolean;
  side: { requester: boolean; supplier: boolean };
  actions: RequisitionAction[];
}
