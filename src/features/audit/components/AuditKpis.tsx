import { Activity, ShieldAlert, ShieldCheck, ShieldX, UserX } from 'lucide-react';
import Link from 'next/link';
import { cn, formatNumber } from '@/lib/utils';
import type { AuditStats } from '../types';
import { formatAuditDateTime } from './audit-ui';

interface AuditKpisProps {
  stats: AuditStats;
  timeZone: string;
  /** Link para a lista com os filtros do indicador */
  hrefFor: (changes: Record<string, string | null>) => string;
}

/** AAAA-MM-DD de há n dias (UTC). */
function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

/** UC-A05 — indicadores da trilha de auditoria (clicáveis: aplicam o filtro correspondente). */
export function AuditKpis({ stats, timeZone, hrefFor }: AuditKpisProps) {
  const today = isoDaysAgo(0);
  const yesterday = isoDaysAgo(1);
  const weekAgo = isoDaysAgo(7);
  const verification = stats.chain.lastVerification;
  const items = [
    {
      key: 'events',
      label: 'Eventos nas últimas 24 h',
      value: formatNumber(stats.eventsLast24h),
      detail: 'Todas as categorias',
      href: hrefFor({ from: yesterday, to: today }),
      icon: Activity,
      tone: 'text-link',
    },
    {
      key: 'failed',
      label: 'Falhas nas últimas 24 h',
      value: formatNumber(stats.failedLast24h),
      detail: `${formatNumber(stats.loginFailuresLast24h)} de login ou 2FA`,
      href: hrefFor({ from: yesterday, to: today, result: 'FAILED' }),
      icon: UserX,
      tone: stats.failedLast24h > 0 ? 'text-status-out' : 'text-muted',
    },
    {
      key: 'critical',
      label: 'Alta/crítica (7 dias)',
      value: formatNumber(stats.highCriticalLast7d),
      detail: 'Bloqueios, reutilização de tokens, configurações…',
      href: hrefFor({ from: weekAgo, to: today, severity: 'HIGH,CRITICAL' }),
      icon: ShieldAlert,
      tone: stats.highCriticalLast7d > 0 ? 'text-status-expiring' : 'text-muted',
    },
  ];
  const ChainIcon = !verification ? ShieldCheck : verification.ok ? ShieldCheck : ShieldX;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ key, label, value, detail, href, icon: Icon, tone }) => (
        <Link key={key} href={href} className="rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:bg-surface-muted/60">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted">{label}</span>
            <Icon className={cn('size-4', tone)} aria-hidden />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
          <p className="truncate text-sm text-muted">{detail}</p>
        </Link>
      ))}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted">Integridade</span>
          <ChainIcon className={cn('size-4', verification && !verification.ok ? 'text-status-out' : 'text-status-ok')} aria-hidden />
        </div>
        <p className="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(stats.chain.sealed)}</p>
        <p className="text-sm text-muted">
          selados · {formatNumber(stats.chain.unsealed)} por selar
          <br />
          {verification
            ? `${verification.ok ? 'Íntegra' : 'Cadeia comprometida'} em ${formatAuditDateTime(verification.at, timeZone)}`
            : 'Ainda não verificada'}
        </p>
      </div>
    </div>
  );
}
