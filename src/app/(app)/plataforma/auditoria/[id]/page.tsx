import type { Metadata } from 'next';
import { AuditDetailPage } from '@/features/audit/components/AuditDetailPage';
import { requireRole } from '@/lib/auth/session';
import type { SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Evento de auditoria' };

/** UC-S15 / UC-A05 — Detalhe de um evento da auditoria da Plataforma. */
export default async function PlatformAuditEventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  await requireRole('PLATFORM_ADMIN');
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <AuditDetailPage mode="platform" id={id} searchParams={query} />;
}
