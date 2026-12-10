import type { BadgeTone } from '@/components/ui/badge';
import type { ExpiryLotRow, ExpiryTab } from './types';

export const TAB_ORDER: ExpiryTab[] = ['EXPIRED', 'EXPIRING_7', 'EXPIRING_30', 'ALL'];

export const TAB_LABEL: Record<ExpiryTab, string> = {
  EXPIRED: 'Expirados',
  EXPIRING_7: 'A expirar (7 dias)',
  EXPIRING_30: 'A expirar (30 dias)',
  ALL: 'Todos',
};

/** Parâmetros da API para cada separador. */
export const TAB_QUERY: Record<ExpiryTab, { status: 'EXPIRED' | 'EXPIRING' | 'ALL'; days?: number }> = {
  EXPIRED: { status: 'EXPIRED' },
  EXPIRING_7: { status: 'EXPIRING', days: 7 },
  EXPIRING_30: { status: 'EXPIRING', days: 30 },
  ALL: { status: 'ALL' },
};

/** UC-S11 Validades 3 — expirados a vermelho; a expirar a laranja. */
export function expiryBadge(row: Pick<ExpiryLotRow, 'daysToExpire' | 'state'>): { tone: BadgeTone; label: string } {
  const d = row.daysToExpire;
  if (d < 0) return { tone: 'out', label: d === -1 ? 'Expirou ontem' : `Expirado há ${-d} dias` };
  const label = d === 0 ? 'Expira hoje' : d === 1 ? 'Amanhã' : `${d} dias`;
  if (row.state === 'EXPIRING' || d <= 30) return { tone: 'expiring', label };
  return { tone: 'neutral', label };
}
