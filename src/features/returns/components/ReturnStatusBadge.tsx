import { Badge } from '@/components/ui/badge';
import { RETURN_STATUS_LABEL, RETURN_STATUS_TONE } from '../labels';
import type { SupplierReturnStatus } from '../types';

export function ReturnStatusBadge({ status }: { status: SupplierReturnStatus }) {
  return (
    <Badge tone={RETURN_STATUS_TONE[status]} dot>
      {RETURN_STATUS_LABEL[status]}
    </Badge>
  );
}
