import type { PaymentMethod, SaleStatus } from './types';

export const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'CARD', 'TRANSFER', 'OTHER'];

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  CASH: 'Numerário',
  CARD: 'Cartão / TPA',
  TRANSFER: 'Transferência',
  OTHER: 'Outro',
};

export const SALE_STATUS_LABEL: Record<SaleStatus, string> = {
  ISSUED: 'Registada',
  CANCELLED: 'Anulada',
};

export const DEFAULT_CUSTOMER = 'Consumidor final';
