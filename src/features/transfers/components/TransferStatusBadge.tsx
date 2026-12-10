import { Badge } from '@/components/ui/badge';
import { STATUS_LABEL, STATUS_TONE } from '../labels';
import type { TransferStatus } from '../types';

export function TransferStatusBadge({ status, overdue }: { status: TransferStatus; overdue?: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Badge tone={STATUS_TONE[status]} dot>
        {STATUS_LABEL[status]}
      </Badge>
      {overdue && <Badge tone="out">Em atraso</Badge>}
    </span>
  );
}
