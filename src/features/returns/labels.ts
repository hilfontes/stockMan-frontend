import type { BadgeTone } from '@/components/ui/badge';
import type { SupplierReturnReason, SupplierReturnResolution, SupplierReturnStatus, SupplierReturnTab, TransferReturnReason } from './types';

export const RETURN_STATUS_LABEL: Record<SupplierReturnStatus, string> = {
  DRAFT: 'Rascunho',
  PENDING_APPROVAL: 'Aguarda Aprovação',
  APPROVED: 'Por Expedir',
  SHIPPED: 'Expedida',
  REJECTED: 'Rejeitada',
  CANCELLED: 'Cancelada',
};

export const RETURN_STATUS_TONE: Record<SupplierReturnStatus, BadgeTone> = {
  DRAFT: 'neutral',
  PENDING_APPROVAL: 'watch',
  APPROVED: 'info',
  SHIPPED: 'ok',
  REJECTED: 'out',
  CANCELLED: 'neutral',
};

export const RETURN_TAB_LABEL: Record<SupplierReturnTab, string> = {
  ALL: 'Todas',
  DRAFT: 'Rascunho',
  PENDING_APPROVAL: 'Por Aprovar',
  APPROVED: 'Por Expedir',
  SHIPPED: 'Expedidas',
  CANCELLED: 'Canceladas / Rejeitadas',
};

/** UC-T10 2 — motivos da devolução a fornecedor. */
export const RETURN_REASON_LABEL: Record<SupplierReturnReason, string> = {
  DEFECT: 'Defeito',
  EXPIRY: 'Validade',
  EXCESS: 'Excesso face à encomenda',
  SUPPLY_ERROR: 'Erro de fornecimento',
  OTHER: 'Outro',
};

/** UC-T10 7 — resolução com o fornecedor. */
export const RESOLUTION_LABEL: Record<SupplierReturnResolution, string> = {
  CREDIT_NOTE: 'Nota de Crédito',
  REPLACEMENT: 'Substituição',
  NO_COMPENSATION: 'Sem compensação',
};

/** UC-T10 Retorno — motivos do retorno ao ponto de origem. */
export const TRANSFER_RETURN_REASON_LABEL: Record<TransferReturnReason, string> = {
  DAMAGED: 'Danificado',
  WRONG_SHIPMENT: 'Enviado por engano',
  REFUSED: 'Recusado',
  OTHER: 'Outro',
};

const EVENT_LABEL: Record<string, string> = {
  CREATED: 'Devolução criada',
  UPDATED: 'Rascunho atualizado',
  SUBMITTED: 'Submetida',
  AUTO_APPROVED: 'Aprovada automaticamente (dentro do limite)',
  APPROVAL_REQUESTED: 'Aguarda aprovação do Administrador da UN',
  APPROVED: 'Aprovada',
  REJECTED: 'Rejeitada',
  SHIPPED: 'Saída confirmada — stock atualizado',
  CANCELLED: 'Cancelada',
  RESOLVED: 'Resolução com o fornecedor registada',
  NOTE_PRINTED: 'Nota de Devolução impressa',
  NOTE_REPRINTED: 'Nota de Devolução reimpressa',
};

export function returnEventLabel(action: string): string {
  return EVENT_LABEL[action] ?? action;
}

/** "Original", "2.ª via", "3.ª via"… */
export function copyLabel(printCount: number): string {
  return printCount > 0 ? `${printCount + 1}.ª via` : 'Original';
}
