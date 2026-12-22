export type SaleStatus = 'ISSUED' | 'CANCELLED';
export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER' | 'OTHER';
export type SaleAction = 'CANCEL' | 'SET_FISCAL_DOCUMENT';

/** Ponto de stock onde o utilizador pode vender, com as regras de IVA da UN. */
export interface SalePoint {
  id: string;
  code: string;
  name: string;
  active: boolean;
  sellable: boolean;
  address: string | null;
  phone: string | null;
  businessUnitId: string;
  businessUnitCode: string;
  businessUnitName: string;
  businessUnitNif: string | null;
  businessUnitAddress: string | null;
  taxRate: number;
  pricesIncludeTax: boolean;
}

export interface SaleProduct {
  id: string;
  sku: string;
  name: string;
  unitCode: string;
  active: boolean;
  tracksExpiry: boolean;
  salePrice: number | null;
  costPrice: number;
  vatRate: number | null;
  barcodes: string[];
  available: number;
}

export interface SaleListRow {
  id: string;
  number: string;
  status: SaleStatus;
  createdAt: string;
  stockPoint: { id: string; code: string; name: string };
  customerName: string;
  customerNif: string | null;
  paymentMethod: PaymentMethod;
  lineCount: number;
  taxTotal: number;
  total: number;
  fiscalDocumentNumber: string | null;
  createdBy: { id: string; name: string };
}

export interface SaleKpis {
  today: { count: number; total: number };
  month: { count: number; total: number; tax: number };
  cancelledThisMonth: number;
}

export interface SaleListResult {
  items: SaleListRow[];
  total: number;
  page: number;
  pageSize: number;
  kpis: SaleKpis;
}

type UserRef = { id: string; name: string } | null;

export interface SaleDetail {
  sale: {
    id: string;
    organizationId: string;
    stockPointId: string;
    number: string;
    status: SaleStatus;
    total: number;
    fiscalDocumentNumber: string | null;
    customerName: string;
    customerNif: string | null;
    customerPhone: string | null;
    paymentMethod: PaymentMethod;
    pricesIncludeTax: boolean;
    netTotal: number;
    discountTotal: number;
    taxTotal: number;
    costTotal: number;
    notes: string | null;
    createdAt: string;
    cancelledAt: string | null;
    cancellationReason: string | null;
    users: { createdBy: UserRef; cancelledBy: UserRef };
    lines: {
      id: string;
      lineNo: number;
      product: { id: string; sku: string; name: string; unitCode: string };
      quantity: number;
      unitPrice: number;
      discountPct: number;
      taxRate: number;
      discount: number;
      netAmount: number;
      taxAmount: number;
      total: number;
      unitCost: number;
      lots: { lotNumber: string; quantity: number }[];
    }[];
  };
  point: SalePoint;
  actions: SaleAction[];
  margin: number;
}

export interface Shortfall {
  productId: string;
  lotNumber?: string | null;
  requested: number;
  available: number;
}
