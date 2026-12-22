import { Badge } from '@/components/ui/badge';
import { SALE_STATUS_LABEL } from '../labels';
import type { SaleStatus } from '../types';

export function SaleStatusBadge({ status }: { status: SaleStatus }) {
  return (
    <Badge tone={status === 'ISSUED' ? 'ok' : 'out'} dot>
      {SALE_STATUS_LABEL[status]}
    </Badge>
  );
}
