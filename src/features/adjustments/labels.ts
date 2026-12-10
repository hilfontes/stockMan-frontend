import type { BadgeTone } from '@/components/ui/badge';
import type { AdjustmentAction, AdjustmentDirection, AdjustmentReason, AdjustmentStatus, AdjustmentTab } from './types';

export const STATUS_LABEL: Record<AdjustmentStatus, string> = {
  DRAFT: 'Rascunho',
  SUBMITTED: 'Por Aprovar',
  APPROVED: 'Aprovado',
  REJECTED: 'Rejeitado',
  CANCELLED: 'Cancelado',
};

export const STATUS_TONE: Record<AdjustmentStatus, BadgeTone> = {
  DRAFT: 'neutral',
  SUBMITTED: 'watch',
  APPROVED: 'ok',
  REJECTED: 'out',
  CANCELLED: 'neutral',
};

export const TAB_LABEL: Record<AdjustmentTab, string> = {
  ALL: 'Todos',
  DRAFT: 'Rascunho',
  SUBMITTED: 'Por Aprovar',
  APPROVED: 'Aprovados',
  REJECTED: 'Rejeitados',
  CANCELLED: 'Cancelados',
};

export const TAB_ORDER: AdjustmentTab[] = ['ALL', 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'CANCELLED'];

/** UC-S09 2.2 */
export const DIRECTION_LABEL: Record<AdjustmentDirection, string> = {
  OUT: 'Saída (quebra/perda)',
  IN: 'Entrada (sobra/correção)',
};

export const DIRECTION_SHORT: Record<AdjustmentDirection, string> = {
  OUT: 'Saída',
  IN: 'Entrada',
};

/** UC-S09 2.3 */
export const REASON_LABEL: Record<AdjustmentReason, string> = {
  BREAKAGE: 'Quebra/Dano',
  THEFT: 'Furto/Extravio',
  EXPIRED: 'Produto Expirado',
  INTERNAL_CONSUMPTION: 'Consumo Interno',
  GIFT_SAMPLE: 'Oferta/Amostra',
  ERROR_CORRECTION: 'Correção de Erro',
  OTHER: 'Outro',
};

export const REASONS = Object.keys(REASON_LABEL) as AdjustmentReason[];

export const ACTION_LABEL: Record<AdjustmentAction, string> = {
  EDIT: 'Editar',
  DELETE: 'Eliminar',
  SUBMIT: 'Submeter',
  APPROVE: 'Aprovar',
  REJECT: 'Rejeitar',
  CANCEL: 'Cancelar',
};

const EVENT_LABEL: Record<string, string> = {
  CREATED: 'Ajuste criado',
  UPDATED: 'Rascunho atualizado',
  SUBMITTED: 'Submetido para aprovação',
  AUTO_APPROVED: 'Aprovado automaticamente — stock atualizado',
  APPROVED: 'Aprovado — stock atualizado',
  REJECTED: 'Rejeitado',
  CANCELLED: 'Cancelado',
};

export function eventLabel(action: string): string {
  return EVENT_LABEL[action] ?? action;
}

export function reasonText(reason: AdjustmentReason, description: string | null): string {
  return reason === 'OTHER' && description ? `Outro: ${description}` : REASON_LABEL[reason];
}
