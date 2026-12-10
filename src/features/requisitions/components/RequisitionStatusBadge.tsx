import { Badge } from '@/components/ui/badge';
import { STATUS_LABEL, STATUS_TONE } from '../labels';
import type { RequisitionPriority, RequisitionStatus } from '../types';

export function RequisitionStatusBadge({ status, balanceOpen, priority }: { status: RequisitionStatus; balanceOpen?: boolean; priority?: RequisitionPriority }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Badge tone={STATUS_TONE[status]} dot>
        {STATUS_LABEL[status]}
      </Badge>
      {status === 'PARTIALLY_FULFILLED' && balanceOpen && <Badge tone="watch">Saldo em aberto</Badge>}
      {priority === 'URGENT' && <Badge tone="out">Urgente</Badge>}
    </span>
  );
}
