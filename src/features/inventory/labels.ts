import type { BadgeTone } from '@/components/ui/badge';
import type { InventoryStatus, InventoryTab, InventoryType, UncountedPolicy } from './types';

export const STATUS_LABEL: Record<InventoryStatus, string> = {
  DRAFT: 'Rascunho',
  COUNTING: 'Em Contagem',
  REVIEW: 'Em Revisão',
  PENDING_APPROVAL: 'Aguarda Aprovação',
  REGULARIZED: 'Regularizado',
  CANCELLED: 'Cancelado',
};

export const STATUS_TONE: Record<InventoryStatus, BadgeTone> = {
  DRAFT: 'neutral',
  COUNTING: 'info',
  REVIEW: 'watch',
  PENDING_APPROVAL: 'low',
  REGULARIZED: 'ok',
  CANCELLED: 'neutral',
};

export const TAB_LABEL: Record<InventoryTab, string> = {
  ALL: 'Todos',
  DRAFT: 'Rascunho',
  COUNTING: 'Em Contagem',
  REVIEW: 'Em Revisão',
  PENDING_APPROVAL: 'Aguarda Aprovação',
  REGULARIZED: 'Regularizados',
  CANCELLED: 'Cancelados',
};

export const TAB_ORDER: InventoryTab[] = ['ALL', 'DRAFT', 'COUNTING', 'REVIEW', 'PENDING_APPROVAL', 'REGULARIZED', 'CANCELLED'];

export const TYPE_LABEL: Record<InventoryType, string> = {
  TOTAL: 'Total',
  CATEGORY: 'Por Categoria',
  LIST: 'Por Lista de Produtos',
  CYCLIC: 'Cíclico',
};

export const TYPE_HINT: Record<InventoryType, string> = {
  TOTAL: 'Todos os produtos com saldo no ponto de stock.',
  CATEGORY: 'Produtos das categorias escolhidas (inclui subcategorias).',
  LIST: 'Apenas os produtos que escolher.',
  CYCLIC: 'Os N produtos há mais tempo sem contagem (e, depois, com mais movimento).',
};

export const UNCOUNTED_LABEL: Record<UncountedPolicy, string> = {
  KEEP_SYSTEM: 'Manter a quantidade do sistema',
  ZERO: 'Considerar zero',
};

const EVENT_LABEL: Record<string, string> = {
  CREATED: 'Inventário criado',
  UPDATED: 'Rascunho atualizado (linhas regeneradas)',
  COUNT_STARTED: 'Contagem iniciada — quantidades do sistema fixadas',
  LINE_ADDED: 'Produto não previsto adicionado',
  COUNT_CLOSED: 'Contagem concluída — em revisão',
  RECOUNT_REQUESTED: 'Recontagem pedida',
  APPROVAL_REQUESTED: 'Regularização enviada para aprovação',
  RETURNED: 'Devolvido para revisão',
  APPROVED: 'Regularização aprovada',
  REGULARIZED: 'Regularizado — stock ajustado',
  CANCELLED: 'Cancelado',
};

export function eventLabel(action: string): string {
  return EVENT_LABEL[action] ?? action;
}
