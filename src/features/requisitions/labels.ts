import type { BadgeTone } from '@/components/ui/badge';
import type { RequisitionAction, RequisitionKpi, RequisitionStatus, RequisitionTab } from './types';

export const STATUS_LABEL: Record<RequisitionStatus, string> = {
  DRAFT: 'Rascunho',
  SUBMITTED: 'Submetida',
  IN_ANALYSIS: 'Em Análise',
  FULFILLED: 'Atendida',
  PARTIALLY_FULFILLED: 'Atendida Parcialmente',
  REFUSED: 'Recusada',
  CANCELLED: 'Cancelada',
};

export const STATUS_TONE: Record<RequisitionStatus, BadgeTone> = {
  DRAFT: 'neutral',
  SUBMITTED: 'watch',
  IN_ANALYSIS: 'info',
  FULFILLED: 'ok',
  PARTIALLY_FULFILLED: 'low',
  REFUSED: 'out',
  CANCELLED: 'neutral',
};

export const STATUS_ORDER: RequisitionStatus[] = ['DRAFT', 'SUBMITTED', 'IN_ANALYSIS', 'PARTIALLY_FULFILLED', 'FULFILLED', 'REFUSED', 'CANCELLED'];

export const TAB_LABEL: Record<RequisitionTab, string> = {
  MINE: 'Minhas requisições',
  TO_FULFIL: 'A atender',
  ALL: 'Todas',
};

export const KPI_LABEL: Record<RequisitionKpi, string> = {
  TO_FULFIL: 'Por atender',
  AWAITING: 'Aguardam atendimento',
  DRAFTS: 'Rascunhos',
  URGENT: 'Urgentes em aberto',
};

export const ACTION_LABEL: Record<RequisitionAction, string> = {
  EDIT: 'Editar',
  DELETE: 'Eliminar',
  SUBMIT: 'Submeter',
  CANCEL: 'Cancelar',
  START_ANALYSIS: 'Iniciar análise',
  FULFIL: 'Atender',
  REFUSE: 'Recusar',
  CLOSE_BALANCE: 'Fechar saldo',
  REDIRECT: 'Redirecionar saldo',
  DUPLICATE: 'Duplicar',
};

const EVENT_LABEL: Record<string, string> = {
  CREATED: 'Requisição criada',
  DUPLICATED: 'Criada por duplicação',
  UPDATED: 'Rascunho atualizado',
  SUBMITTED: 'Submetida ao ponto fornecedor',
  ANALYSIS_STARTED: 'Em análise pelo fornecedor',
  FULFILLED: 'Atendida — remessa gerada',
  PARTIALLY_FULFILLED: 'Atendida parcialmente — remessa gerada',
  BALANCE_CLOSED: 'Saldo em aberto fechado',
  REDIRECTED: 'Saldo redirecionado para outro ponto',
  CREATED_FROM_REDIRECT: 'Criada com o saldo de outra requisição',
  FULFILMENT_REVERTED: 'Remessa anulada — requisição reaberta',
  REFUSED: 'Recusada',
  CANCELLED: 'Cancelada',
};

export function eventLabel(action: string): string {
  return EVENT_LABEL[action] ?? action;
}
