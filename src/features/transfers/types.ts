import type { Paginated } from '@/types/api';

export type TransferStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'AWAITING_DESTINATION'
  | 'APPROVED'
  | 'SHIPPED'
  | 'RECEIVED'
  | 'RECEIVED_WITH_DISCREPANCIES'
  | 'CLOSED'
  | 'REJECTED'
  | 'CANCELLED';

export type TransferType = 'INTERNAL' | 'INTER_UNIT' | 'REPLENISHMENT' | 'REQUISITION_FULFILMENT' | 'RETURN';
export type TransferPriority = 'NORMAL' | 'URGENT';
export type TransferTab = 'ALL' | 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'SHIPPED' | 'RECEIVED' | 'DISCREPANCIES' | 'CLOSED' | 'CANCELLED';
export type TransferKpi = 'TO_APPROVE' | 'TO_SHIP' | 'IN_TRANSIT' | 'OVERDUE' | 'TO_RECEIVE' | 'DISCREPANCIES';
export type TransferDirection = 'ALL' | 'SENT' | 'RECEIVED';
export type TransportMode = 'OWN_VEHICLE' | 'CARRIER' | 'HAND_DELIVERY';

export type TransferAction =
  | 'EDIT'
  | 'DELETE'
  | 'SUBMIT'
  | 'WITHDRAW'
  | 'APPROVE'
  | 'REJECT'
  | 'ACCEPT'
  | 'DECLINE'
  | 'SHIP'
  | 'RECEIVE'
  | 'REFUSE'
  | 'RESOLVE'
  | 'CANCEL'
  | 'DUPLICATE'
  | 'PRINT_GUIDE';

export type DiscrepancyType = 'SHORTAGE' | 'SURPLUS' | 'DAMAGE';
export type DiscrepancyStatus = 'OPEN' | 'DISPUTED' | 'RESOLVED';
export type DiscrepancyResolution =
  | 'FOUND_AT_ORIGIN'
  | 'COMPLEMENTARY_SHIPMENT'
  | 'TRANSIT_LOSS'
  | 'ORIGIN_ERROR_CONFIRMED'
  | 'RETURN_TO_ORIGIN'
  | 'ACCEPT_AS_ENTRY'
  | 'WRITE_OFF'
  | 'ACCEPT_DAMAGED';
export type Responsible = 'ORIGIN' | 'CARRIER' | 'DESTINATION';

export interface UserRef {
  id: string;
  name: string;
}

export interface TransferPointRef {
  id: string;
  code: string;
  name: string;
  businessUnitId: string;
  businessUnitCode: string;
  businessUnitName: string;
}

export interface TransferListRow {
  id: string;
  number: string | null;
  status: TransferStatus;
  type: TransferType;
  priority: TransferPriority;
  createdAt: string;
  submittedAt: string | null;
  shippedAt: string | null;
  expectedArrivalDate: string | null;
  origin: TransferPointRef;
  destination: TransferPointRef;
  interUnit: boolean;
  createdBy: UserRef;
  lineCount: number;
  totalQty: number;
  totalValue: number;
  overdue: boolean;
  actions: TransferAction[];
  primaryAction: TransferAction | null;
}

export interface TransferKpis {
  toApprove: number;
  toShip: number;
  inTransit: number;
  overdue: number;
  toReceive: number;
  discrepancies: number;
}

export interface TransferListResult extends Paginated<TransferListRow> {
  tabs: Record<TransferTab, number>;
  kpis: TransferKpis;
}

export interface StockSnapshot {
  quantity: number;
  reserved: number;
  minStock: number;
  maxStock: number | null;
}

export interface PointDetail extends TransferPointRef {
  active: boolean;
  canSendTransfers: boolean;
  canReceiveTransfers: boolean;
  businessUnitActive: boolean;
  requiresInternalTransferApproval: boolean;
  allowSelfApproval: boolean;
  blindReceiving: boolean;
  transitAlertDays: number;
  address: string | null;
  phone: string | null;
  businessUnitNif: string | null;
  businessUnitAddress: string | null;
}

export interface LineLot {
  lotNumber: string;
  expiryDate: string;
  shippedQty: number;
  receivedQty: number | null;
  damagedQty: number | null;
}

export interface LotOption {
  lotNumber: string;
  expiryDate: string;
  quantity: number;
  expired: boolean;
}

export interface TransferLine {
  id: string;
  lineNo: number;
  productId: string;
  lotNumber: string | null;
  requestedQty: number;
  approvedQty: number | null;
  shippedQty: number | null;
  receivedQty: number | null;
  damagedQty: number | null;
  unitCost: number | null;
  unexpected: boolean;
  lots: LineLot[];
  product: {
    id: string;
    sku: string;
    name: string;
    categoryName: string;
    unitCode: string;
    tracksExpiry: boolean;
    costPrice: number;
    packagings: { name: string; factor: number }[];
  };
  notes: string | null;
  approvalNote: string | null;
  shipNote: string | null;
  receiveNote: string | null;
  value: number;
  originStock: (StockSnapshot & { available: number }) | null;
  destinationStock: StockSnapshot | null;
  lotOptions: LotOption[] | null;
  fefo: { lotNumber: string; expiryDate: string; quantity: number }[] | null;
}

export interface TransferDiscrepancy {
  id: string;
  lineId: string;
  productId: string;
  lotNumber: string | null;
  expiryDate: string | null;
  type: DiscrepancyType;
  quantity: number;
  status: DiscrepancyStatus;
  unitCost: number;
  product: { sku: string; name: string };
  resolution: DiscrepancyResolution | null;
  responsible: Responsible | null;
  comment: string | null;
  disputeReason: string | null;
  resolvedBy: UserRef | null;
  resolvedAt: string | null;
  createdAt: string;
  followUpTransfer: { id: string; number: string | null } | null;
  options: DiscrepancyResolution[];
  canResolve: boolean;
  canDispute: boolean;
}

export interface DocumentEvent {
  id: string;
  action: string;
  user: UserRef | null;
  comment: string | null;
  data: unknown;
  createdAt: string;
}

export interface ReceivingDraft {
  receivedVolumes: number | null;
  lines: { lineId: string; lotNumber?: string; receivedQty: number; damagedQty?: number; notes?: string }[];
  unexpected: { productId: string; receivedQty: number; damagedQty?: number; lotNumber?: string; expiryDate?: string; notes?: string }[];
  savedAt: string;
  savedBy: string;
}

export interface TransferDetail {
  header: {
    id: string;
    number: string | null;
    status: TransferStatus;
    type: TransferType;
    priority: TransferPriority;
    createdById: string;
    originStockPointId: string;
    destinationStockPointId: string;
    originBusinessUnitId: string;
    destinationBusinessUnitId: string;
    requiresDestinationApproval: boolean;
    createdAt: string;
    submittedAt: string | null;
    approvedAt: string | null;
    destinationApprovedAt: string | null;
    shippedAt: string | null;
    receivedAt: string | null;
    closedAt: string | null;
    rejectedAt: string | null;
    cancelledAt: string | null;
    expectedShipDate: string | null;
    expectedArrivalDate: string | null;
    notes: string | null;
    rejectionReason: string | null;
    cancellationReason: string | null;
    volumes: number | null;
    transportMode: TransportMode | null;
    carrierName: string | null;
    vehiclePlate: string | null;
    driverName: string | null;
    receivedVolumes: number | null;
    receivingDraft: ReceivingDraft | null;
    guidePrintCount: number;
    users: Record<'createdBy' | 'approvedBy' | 'destinationApprovedBy' | 'shippedBy' | 'receivedBy' | 'rejectedBy' | 'cancelledBy', UserRef | null>;
  };
  origin: PointDetail;
  destination: PointDetail;
  lines: TransferLine[];
  discrepancies: TransferDiscrepancy[];
  events: DocumentEvent[];
  parent: { id: string; number: string | null } | null;
  /** UC-T09 — requisição que originou a remessa (atendimento). */
  requisition: { id: string; number: string | null } | null;
  /** UC-T10 — motivo do retorno ao ponto de origem (remessas do tipo RETURN). */
  returnReason: 'DAMAGED' | 'WRONG_SHIPMENT' | 'REFUSED' | 'OTHER' | null;
  followUps: { id: string; number: string | null; type: TransferType; status: TransferStatus }[];
  totals: { lines: number; quantity: number; value: number };
  interUnit: boolean;
  overdue: boolean;
  blind: boolean;
  actions: TransferAction[];
  primaryAction: TransferAction | null;
}

export interface TransferPoints {
  origins: TransferPointRef[];
  destinations: TransferPointRef[];
}

export interface ProductCandidate {
  id: string;
  sku: string;
  name: string;
  unitCode: string;
  tracksExpiry: boolean;
  costPrice: number;
  barcodes: string[];
  packagings: { name: string; factor: number }[];
  origin: StockSnapshot;
  destination: StockSnapshot | null;
  available: number;
}
