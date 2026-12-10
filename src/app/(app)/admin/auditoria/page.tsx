import type { Metadata } from 'next';
import { AuditView } from '@/features/audit/components/AuditView';
import { requireRole } from '@/lib/auth/session';
import type { SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Auditoria' };

/** 00-visao-geral ponto 20 / regra 7.5, UC-A05 — Trilha de auditoria da Organização. */
export default async function AuditPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'VIEWER');
  return <AuditView mode="organization" session={session} params={await searchParams} />;
}
