import type { BadgeTone } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import type { AlertDocumentType, AlertLevel, AlertStatus } from './types';

export const LEVEL_LABEL: Record<AlertLevel, string> = {
  OUT: 'Sem Stock',
  LOW: 'Stock Baixo',
};

export const LEVEL_TONE: Record<AlertLevel, BadgeTone> = {
  OUT: 'out',
  LOW: 'low',
};

export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = {
  OPEN: 'Aberto',
  IN_PROGRESS: 'Em tratamento',
};

export const DOCUMENT_TYPE_LABEL: Record<AlertDocumentType, string> = {
  TRANSFER: 'Remessa',
  REQUISITION: 'Requisição',
  SUPPLIER_RECEIPT: 'Receção prevista',
};

/** Ligação para o documento que trata o alerta (UC-S11 passo 7). */
export function documentHref(type: AlertDocumentType, id: string): string {
  switch (type) {
    case 'TRANSFER':
      return `${ROUTES.transfers}/${id}`;
    case 'REQUISITION':
      return `${ROUTES.requisitions}/${id}`;
    default:
      return `${ROUTES.receiving}/${id}`;
  }
}
