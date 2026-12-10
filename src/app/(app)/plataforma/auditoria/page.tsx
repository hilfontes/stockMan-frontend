import type { Metadata } from 'next';
import { AuditView } from '@/features/audit/components/AuditView';
import { requireRole } from '@/lib/auth/session';
import type { SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Auditoria da Plataforma' };

/** UC-S15 / UC-A05 — Auditoria da Plataforma (Organizações, Super Admins, acessos e segurança). */
export default async function PlatformAuditPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('PLATFORM_ADMIN');
  return <AuditView mode="platform" session={session} params={await searchParams} />;
}
