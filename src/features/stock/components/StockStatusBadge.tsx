import { Badge, type BadgeTone } from '@/components/ui/badge';
import type { StockStatus } from '@/features/dashboard/types';

const STATUS: Record<StockStatus, { label: string; short: string; tone: BadgeTone }> = {
  OK: { label: 'Em Stock', short: 'Saudável', tone: 'ok' },
  LOW: { label: 'Stock Baixo', short: 'Baixo', tone: 'low' },
  OUT: { label: 'Sem Stock', short: 'Sem Stock', tone: 'out' },
  EXCESS: { label: 'Excesso', short: 'Excesso', tone: 'excess' },
  WATCH: { label: 'Em Observação', short: 'Observação', tone: 'watch' },
};

/** Etiqueta de estado "● Stock Baixo" (00-visao-geral 6.3). */
export function StockStatusBadge({ status, short = false }: { status: StockStatus; short?: boolean }) {
  const config = STATUS[status];
  return (
    <Badge tone={config.tone} dot>
      {short ? config.short : config.label}
    </Badge>
  );
}
