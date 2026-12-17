import type { Paginated } from '@/types/api';

export type AlertStatus = 'OPEN' | 'IN_PROGRESS';
export type AlertLevel = 'LOW' | 'OUT';
export type AlertDocumentType = 'TRANSFER' | 'REQUISITION' | 'SUPPLIER_RECEIPT';

export interface SuggestedOrigin {
  kind: 'POINT' | 'SUPPLIER' | 'NONE';
  id: string | null;
  name: string | null;
  businessUnitId: string | null;
  businessUnitName: string | null;
  /** null quando o utilizador não pode ver o stock do ponto. */
  surplus: number | null;
  sameBusinessUnit: boolean;
  /** O utilizador tem acesso ao ponto (pode criar a remessa a partir dele). */
  accessible: boolean;
}

export interface ReplenishmentAlert {
  id: string;
  status: AlertStatus;
  level: AlertLevel;
  openedAt: string;
  document: { type: AlertDocumentType; id: string; number: string | null } | null;
  stockPoint: { id: string; code: string; name: string; businessUnitId: string; businessUnitCode: string; businessUnitName: string };
  product: {
    id: string;
    sku: string;
    name: string;
    unitCode: string;
    categoryId: string;
    categoryName: string;
    costPrice: number;
    preferredSupplier: { id: string; name: string } | null;
    packagingFactor: number | null;
  };
  quantity: number;
  reserved: number;
  available: number;
  minStock: number;
  maxStock: number | null;
  incoming: number;
  dailyConsumption: number;
  daysLeft: number | null;
  suggestedQty: number;
  suggestedOrigin: SuggestedOrigin;
}

export interface ReplenishmentKpis {
  open: number;
  out: number;
  low: number;
  inProgress: number;
}

export interface ReplenishmentListResult extends Paginated<ReplenishmentAlert> {
  kpis: ReplenishmentKpis;
}
