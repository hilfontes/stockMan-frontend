import type { RecordStatus } from '@/types/api';

export interface ProductListRow {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  categoryName: string;
  unitCode: string;
  costPrice: number;
  salePrice: number | null;
  tracksExpiry: boolean;
  status: RecordStatus;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  unitOfMeasureId: string;
  preferredSupplierId: string | null;
  description: string | null;
  brand: string | null;
  costPrice: number;
  salePrice: number | null;
  vatRate: number | null;
  tracksExpiry: boolean;
  expiryAlertDays: number;
  defaultMinStock: number;
  defaultMaxStock: number | null;
  barcodes: string[];
  packagings: { name: string; factor: number }[];
  hasMovements: boolean;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UnitOfMeasure {
  id: string;
  code: string;
  name: string;
  status: RecordStatus;
}
