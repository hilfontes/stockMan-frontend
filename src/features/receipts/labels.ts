import type { BadgeTone } from '@/components/ui/badge';
import type { ReceiptStatus, ReceiptTab, SupplierDocumentType } from './types';

export const RECEIPT_STATUS_LABEL: Record<ReceiptStatus, string> = {
  EXPECTED: 'Prevista',
  IN_PROGRESS: 'Em Curso',
  PENDING_APPROVAL: 'Aguarda Aprovação',
  CONFIRMED: 'Confirmada',
  CANCELLED: 'Cancelada',
  VOIDED: 'Anulada',
};

export const RECEIPT_STATUS_TONE: Record<ReceiptStatus, BadgeTone> = {
  EXPECTED: 'info',
  IN_PROGRESS: 'watch',
  PENDING_APPROVAL: 'low',
  CONFIRMED: 'ok',
  CANCELLED: 'neutral',
  VOIDED: 'out',
};

export const RECEIPT_TAB_LABEL: Record<ReceiptTab, string> = {
  ALL: 'Todas',
  EXPECTED: 'Previstas',
  IN_PROGRESS: 'Em Curso',
  PENDING_APPROVAL: 'Aguardam Aprovação',
  CONFIRMED: 'Confirmadas',
  CANCELLED: 'Canceladas / Anuladas',
};

export const DOCUMENT_TYPE_LABEL: Record<SupplierDocumentType, string> = {
  DELIVERY_NOTE: 'Guia de Remessa',
  INVOICE: 'Fatura',
  INVOICE_RECEIPT: 'Fatura-Recibo',
};
