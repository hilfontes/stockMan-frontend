import type { StockStatus } from '@/features/dashboard/types';

export interface ProductPointStock {
  stockPointId: string;
  stockPointName: string;
  businessUnitId: string;
  businessUnitName: string;
  quantity: number;
  reserved: number;
  available: number;
  incoming: number;
  minStock: number;
  maxStock: number | null;
  minStockOverride: number | null;
  maxStockOverride: number | null;
  daysLeft: number | null;
  status: StockStatus;
}

export interface ProductStockDetail {
  productId: string;
  points: ProductPointStock[];
  lots: { stockPointId: string; lotNumber: string; expiryDate: string; quantity: number }[];
  movements: {
    id: string;
    createdAt: string;
    stockPointId: string;
    type: string;
    direction: 'IN' | 'OUT';
    quantity: number;
    balanceAfter: number;
    documentType: string;
    documentNumber: string;
  }[];
}
