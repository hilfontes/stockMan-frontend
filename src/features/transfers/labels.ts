import type { BadgeTone } from '@/components/ui/badge';
import type {
  DiscrepancyResolution,
  DiscrepancyStatus,
  DiscrepancyType,
  Responsible,
  TransferAction,
  TransferKpi,
  TransferStatus,
  TransferTab,
  TransferType,
  TransportMode,
} from './types';

export const STATUS_LABEL: Record<TransferStatus, string> = {
  DRAFT: 'Rascunho',
  SUBMITTED: 'Submetida',
  AWAITING_DESTINATION: 'Aguarda Destino',
  APPROVED: 'Aprovada',
  SHIPPED: 'Em Trânsito',
  RECEIVED: 'Recebida',
  RECEIVED_WITH_DISCREPANCIES: 'Com Divergências',
  CLOSED: 'Fechada',
  REJECTED: 'Rejeitada',
  CANCELLED: 'Cancelada',
};

export const STATUS_TONE: Record<TransferStatus, BadgeTone> = {
  DRAFT: 'neutral',
  SUBMITTED: 'watch',
  AWAITING_DESTINATION: 'watch',
  APPROVED: 'info',
  SHIPPED: 'excess',
  RECEIVED: 'ok',
  RECEIVED_WITH_DISCREPANCIES: 'low',
  CLOSED: 'ok',
  REJECTED: 'out',
  CANCELLED: 'neutral',
};

export const TYPE_LABEL: Record<TransferType, string> = {
  INTERNAL: 'Interna',
  INTER_UNIT: 'Entre UN',
  REPLENISHMENT: 'Reposição',
  REQUISITION_FULFILMENT: 'Requisição',
  RETURN: 'Devolução',
};

export const TAB_LABEL: Record<TransferTab, string> = {
  ALL: 'Todas',
  DRAFT: 'Rascunho',
  SUBMITTED: 'Por Aprovar',
  APPROVED: 'Aprovadas',
  SHIPPED: 'Em Trânsito',
  RECEIVED: 'Recebidas',
  DISCREPANCIES: 'Com Divergências',
  CLOSED: 'Fechadas',
  CANCELLED: 'Canceladas',
};

export const KPI_LABEL: Record<TransferKpi, string> = {
  TO_APPROVE: 'Por Aprovar',
  TO_SHIP: 'Por Expedir',
  IN_TRANSIT: 'Em Trânsito',
  OVERDUE: 'Em Atraso',
  TO_RECEIVE: 'A Receber',
  DISCREPANCIES: 'Divergências',
};

export const ACTION_LABEL: Record<TransferAction, string> = {
  EDIT: 'Editar',
  DELETE: 'Eliminar',
  SUBMIT: 'Submeter',
  WITHDRAW: 'Retirar Submissão',
  APPROVE: 'Aprovar',
  REJECT: 'Rejeitar',
  ACCEPT: 'Aceitar Remessa',
  DECLINE: 'Recusar Pedido',
  SHIP: 'Expedir',
  RECEIVE: 'Receber',
  REFUSE: 'Recusar Receção',
  RESOLVE: 'Tratar Divergências',
  CANCEL: 'Cancelar',
  DUPLICATE: 'Duplicar',
  PRINT_GUIDE: 'Guia de Remessa',
};

export const TRANSPORT_LABEL: Record<TransportMode, string> = {
  OWN_VEHICLE: 'Viatura própria',
  CARRIER: 'Transportadora',
  HAND_DELIVERY: 'Entrega em mão',
};

export const DISCREPANCY_LABEL: Record<DiscrepancyType, string> = {
  SHORTAGE: 'Falta',
  SURPLUS: 'Sobra',
  DAMAGE: 'Dano',
};

export const DISCREPANCY_TONE: Record<DiscrepancyType, BadgeTone> = {
  SHORTAGE: 'out',
  SURPLUS: 'excess',
  DAMAGE: 'low',
};

export const DISCREPANCY_STATUS_LABEL: Record<DiscrepancyStatus, string> = {
  OPEN: 'Por tratar',
  DISPUTED: 'Em disputa',
  RESOLVED: 'Resolvida',
};

export const RESOLUTION_LABEL: Record<DiscrepancyResolution, string> = {
  FOUND_AT_ORIGIN: 'Encontrado na origem (volta ao stock da origem)',
  COMPLEMENTARY_SHIPMENT: 'Envio complementar (nova remessa aprovada)',
  TRANSIT_LOSS: 'Perda em trânsito (quebra)',
  ORIGIN_ERROR_CONFIRMED: 'Erro da origem confirmado (entra no destino)',
  RETURN_TO_ORIGIN: 'Devolver à origem',
  ACCEPT_AS_ENTRY: 'Aceitar como entrada no destino',
  WRITE_OFF: 'Abater (quebra)',
  ACCEPT_DAMAGED: 'Aceitar danificado no destino',
};

export const RESPONSIBLE_LABEL: Record<Responsible, string> = {
  ORIGIN: 'Origem',
  CARRIER: 'Transportador',
  DESTINATION: 'Destino',
};

const EVENT_LABEL: Record<string, string> = {
  CREATED: 'Remessa criada',
  UPDATED: 'Rascunho atualizado',
  SUBMITTED: 'Submetida para aprovação',
  AUTO_APPROVED: 'Aprovada automaticamente',
  APPROVED: 'Aprovada',
  APPROVED_ORIGIN: 'Aprovada pela origem — aguarda aceitação do destino',
  REJECTED: 'Rejeitada',
  WITHDRAWN: 'Submissão retirada',
  DESTINATION_ACCEPTED: 'Aceite pelo destino',
  DESTINATION_DECLINED: 'Recusada pelo destino',
  SHIPPED: 'Expedida',
  COUNT_SAVED: 'Conferência guardada',
  RECEIVED: 'Receção confirmada',
  RECEIVED_WITH_DISCREPANCIES: 'Recebida com divergências',
  REFUSED: 'Receção recusada — devolvida à origem',
  DISCREPANCY_RESOLVED: 'Divergência tratada',
  DISCREPANCY_DISPUTED: 'Divergência contestada',
  CLOSED: 'Remessa fechada',
  CANCELLED: 'Cancelada',
  CREATED_AS_COMPLEMENT: 'Criada como envio complementar',
  CREATED_AS_RETURN: 'Criada como devolução',
  CREATED_FROM_REMAINDER: 'Criada com o saldo por expedir',
  GUIDE_PRINTED: 'Guia de remessa impressa',
  GUIDE_REPRINTED: 'Guia de remessa reimpressa',
  EXPECTED_CREATED: 'Receção prevista registada',
  APPROVAL_REQUESTED: 'Enviada para aprovação',
  CONFIRMED: 'Confirmada — stock atualizado',
  VOIDED: 'Anulada (estorno)',
};

export function eventLabel(action: string): string {
  return EVENT_LABEL[action] ?? action;
}
