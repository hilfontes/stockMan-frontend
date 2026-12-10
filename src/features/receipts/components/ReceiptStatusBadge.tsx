import { Badge } from '@/components/ui/badge';
import { RECEIPT_STATUS_LABEL, RECEIPT_STATUS_TONE } from '../labels';
import type { ReceiptStatus } from '../types';

export function ReceiptStatusBadge({ status }: { status: ReceiptStatus }) {
  return (
    <Badge tone={RECEIPT_STATUS_TONE[status]} dot>
      {RECEIPT_STATUS_LABEL[status]}
    </Badge>
  );
}
