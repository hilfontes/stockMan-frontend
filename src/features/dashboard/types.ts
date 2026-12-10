import type { Paginated } from '@/types/api';

export type StockStatus = 'OUT' | 'LOW' | 'EXCESS' | 'WATCH' | 'OK';
export type StockTab = 'ALL' | 'LOW' | 'OUT' | 'EXCESS' | 'EXPIRING';

export interface StockRow {
  productId: string;
  sku: string;
  name: string;
  categoryId: string;
  categoryName: string;
  unitCode: string;
  stockPointId: string | null;
  stockPointName: string | null;
  businessUnitName: string | null;
  pointCount: number;
  quantity: number;
  reserved: number;
  available: number;
  incoming: number;
  nextArrival: string | null;
  minStock: number;
  maxStock: number | null;
  costPrice: number;
  value: number;
  dailyConsumption: number;
  daysLeft: number | null;
  nextExpiry: string | null;
  lastMovementAt: string | null;
  status: StockStatus;
  productActive: boolean;
  suggestedQty: number;
}

export interface StockCounts {
  all: number;
  ok: number;
  watch: number;
  low: number;
  out: number;
  excess: number;
  expiring: number;
  totalValue: number;
}

export interface StockListResult extends Paginated<StockRow> {
  context: { stockPointCount: number };
  summary: StockCounts;
  tabs: StockCounts;
}

export interface DashboardResult extends StockListResult {
  kpis: { low: number; out: number; excess: number; expiringLots: number };
  pendingTransfers: { toApprove: number; toShip: number; inTransit: number; toReceive: number };
  valueByPoint: { stockPointId: string; stockPointName: string; businessUnitName: string; value: number }[];
  generatedAt: string;
}

export interface NavBadges {
  replenishment: number;
  transfers: number;
  /** UC-T09 — requisições a atender pelos pontos acessíveis (gestores). */
  requisitions: number;
  expiry: number;
}
