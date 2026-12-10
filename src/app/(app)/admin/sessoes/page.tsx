import type { Metadata } from 'next';
import { SessionsAdminView } from '@/features/security/components/SessionsAdminView';
import { requireRole } from '@/lib/auth/session';
import type { SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Sessões ativas' };

/** UC-A03 4 — sessões ativas da Organização (Super Admin) ou da UN (Admin de UN). */
export default async function AdminSessionsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN');
  return <SessionsAdminView session={session} searchParams={await searchParams} />;
}
