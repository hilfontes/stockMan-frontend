import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DIRECTION_SHORT, STATUS_LABEL, STATUS_TONE } from '../labels';
import type { AdjustmentDirection, AdjustmentStatus } from '../types';

export function AdjustmentStatusBadge({ status, autoApproved }: { status: AdjustmentStatus; autoApproved?: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Badge tone={STATUS_TONE[status]} dot>
        {STATUS_LABEL[status]}
      </Badge>
      {autoApproved && <Badge tone="info">Automático</Badge>}
    </span>
  );
}

/** Saída (vermelho) ou entrada (verde), como nos movimentos. */
export function DirectionBadge({ direction }: { direction: AdjustmentDirection }) {
  const Icon = direction === 'OUT' ? ArrowDownRight : ArrowUpRight;
  return (
    <Badge tone={direction === 'OUT' ? 'out' : 'ok'}>
      <Icon className="size-3" aria-hidden />
      {DIRECTION_SHORT[direction]}
    </Badge>
  );
}
