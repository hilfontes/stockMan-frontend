import type { Metadata } from 'next';
import { AuditDetailPage } from '@/features/audit/components/AuditDetailPage';
import { requireRole } from '@/lib/auth/session';
import type { SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Evento de auditoria' };

/** UC-A05 — Detalhe de um evento da trilha de auditoria da Organização. */
export default async function AuditEventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'VIEWER');
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <AuditDetailPage mode="organization" id={id} searchParams={query} />;
}
