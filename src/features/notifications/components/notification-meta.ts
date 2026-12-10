import {
  AlertTriangle,
  Bell,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Factory,
  PackageX,
  Truck,
  type LucideIcon,
} from 'lucide-react';

/** Ícone por tipo de notificação (prefixo do tipo). */
export function notificationIcon(type: string): LucideIcon {
  if (type === 'STOCK_OUT' || type === 'LOW_STOCK_DIGEST') return PackageX;
  if (type.startsWith('LOT')) return CalendarClock;
  if (type === 'TRANSFER_DISCREPANCY' || type === 'TRANSFER_IN_TRANSIT_OVERDUE') return AlertTriangle;
  if (type.startsWith('TRANSFER')) return Truck;
  if (type.startsWith('REQUISITION')) return ClipboardList;
  if (type.startsWith('INVENTORY') || type.startsWith('ADJUSTMENT')) return ClipboardCheck;
  if (type.startsWith('SUPPLIER')) return Factory;
  return Bell;
}

const RTF = new Intl.RelativeTimeFormat('pt-PT', { numeric: 'auto' });

/** "há 5 minutos", "ontem", … */
export function relativeTime(value: string, now = Date.now()): string {
  const seconds = Math.round((new Date(value).getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return 'agora mesmo';
  if (abs < 3600) return RTF.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return RTF.format(Math.round(seconds / 3600), 'hour');
  if (abs < 30 * 86_400) return RTF.format(Math.round(seconds / 86_400), 'day');
  return new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));
}
