import type { Paginated } from '@/types/api';

export type LotExpiryState = 'EXPIRED' | 'EXPIRING' | 'OK';
export type ExpiryTab = 'EXPIRED' | 'EXPIRING_7' | 'EXPIRING_30' | 'ALL';
export type ExpirySort = 'expiry' | 'value' | 'quantity' | 'product';

export interface ExpiryLotRow {
  id: string;
  lotNumber: string;
  expiryDate: string;
  daysToExpire: number;
  quantity: number;
  value: number;
  onPromotion: boolean;
  state: LotExpiryState;
  stockPoint: { id: string; code: string; name: string };
  businessUnit: { id: string; code: string; name: string };
  product: { id: string; sku: string; name: string; unitCode: string; costPrice: number; expiryAlertDays: number; categoryName: string };
}

export interface ExpiryKpis {
  expired: { count: number; value: number };
  expiring7: { count: number; value: number };
  expiring30: { count: number; value: number };
  valueAtRisk: number;
}

export interface ExpiryLotsResult extends Paginated<ExpiryLotRow> {
  kpis: ExpiryKpis;
  canManage: boolean;
}
