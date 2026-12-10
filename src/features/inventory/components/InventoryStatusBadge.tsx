import { Badge } from '@/components/ui/badge';
import { STATUS_LABEL, STATUS_TONE } from '../labels';
import type { InventoryStatus } from '../types';

export function InventoryStatusBadge({ status }: { status: InventoryStatus }) {
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {STATUS_LABEL[status]}
    </Badge>
  );
}
