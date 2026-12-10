import type { Metadata } from 'next';
import { SessionsAdminView } from '@/features/security/components/SessionsAdminView';
import { requireRole } from '@/lib/auth/session';
import type { SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Sessões ativas' };

/** UC-A03 4 — todas as sessões ativas (Administrador da Plataforma). */
export default async function PlatformSessionsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('PLATFORM_ADMIN');
  return <SessionsAdminView session={session} searchParams={await searchParams} platform />;
}
