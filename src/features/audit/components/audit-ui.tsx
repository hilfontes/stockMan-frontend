import { Badge, type BadgeTone } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import { RESULT_LABELS, SEVERITY_LABELS, type AuditMode, type AuditResult, type AuditSeverity } from '../types';

const SEVERITY_TONE: Record<AuditSeverity, BadgeTone> = { LOW: 'neutral', MEDIUM: 'watch', HIGH: 'expiring', CRITICAL: 'out' };

export function SeverityBadge({ severity }: { severity: AuditSeverity }) {
  return (
    <Badge tone={SEVERITY_TONE[severity] ?? 'neutral'} dot>
      {SEVERITY_LABELS[severity] ?? severity}
    </Badge>
  );
}

export function ResultBadge({ result }: { result: AuditResult }) {
  return <Badge tone={result === 'FAILED' ? 'out' : 'ok'}>{RESULT_LABELS[result] ?? result}</Badge>;
}

/** Página da entidade, quando existe (Organização: só na área da Plataforma; restantes: só na Organização). */
export function entityHref(mode: AuditMode, entityType: string, entityId: string | null, entityName?: string | null): string | null {
  if (!entityId || !/^[0-9a-f-]{36}$/i.test(entityId)) return null;
  if (mode === 'platform') {
    return entityType === 'Organization' && entityName ? `${ROUTES.platform.organizations}?search=${encodeURIComponent(entityName)}` : null;
  }
  const routes: Record<string, string> = {
    Transfer: ROUTES.transfers,
    Requisition: ROUTES.requisitions,
    SupplierReceipt: ROUTES.receiving,
    SupplierReturn: ROUTES.returns,
    Inventory: ROUTES.inventory,
    Adjustment: ROUTES.adjustments,
    Supplier: ROUTES.suppliers,
    StockPoint: ROUTES.stockPoints,
    BusinessUnit: ROUTES.businessUnits,
    User: ROUTES.users,
    Product: ROUTES.products.list,
  };
  const base = routes[entityType];
  return base ? `${base}/${entityId}` : null;
}

export function auditBasePath(mode: AuditMode): string {
  return mode === 'platform' ? ROUTES.platform.audit : ROUTES.audit;
}

/** "10/12/2026, 14:03:27" no fuso da aplicação. */
export function formatAuditDateTime(value: string, timeZone: string): string {
  return new Intl.DateTimeFormat('pt-PT', {
    timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

/** Resumo do User-Agent ("Chrome 131 · Windows"). */
export function describeUserAgent(ua: string | null): string {
  if (!ua) return '—';
  const browser =
    /Edg\/(\d+)/.exec(ua)?.[1] !== undefined
      ? `Edge ${/Edg\/(\d+)/.exec(ua)?.[1]}`
      : /Chrome\/(\d+)/.exec(ua)
        ? `Chrome ${/Chrome\/(\d+)/.exec(ua)?.[1]}`
        : /Firefox\/(\d+)/.exec(ua)
          ? `Firefox ${/Firefox\/(\d+)/.exec(ua)?.[1]}`
          : /Version\/(\d+).*Safari/.exec(ua)
            ? `Safari ${/Version\/(\d+)/.exec(ua)?.[1]}`
            : /node|undici/i.test(ua)
              ? 'Cliente API'
              : 'Outro';
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : null;
  return os ? `${browser} · ${os}` : browser;
}
