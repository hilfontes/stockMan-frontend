import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ListFilters } from '@/components/ui/list-filters';
import { Pagination } from '@/components/ui/pagination';
import { OrganizationManager } from '@/features/platform/components/OrganizationManager';
import type { OrganizationRow } from '@/features/platform/types';
import { api } from '@/lib/api/client';
import { requireRole } from '@/lib/auth/session';
import { listQueryFrom } from '@/lib/list-query';
import { toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type { Paginated } from '@/types/api';

export const metadata: Metadata = { title: 'Organizações' };

/** UC-S15 — Área da Plataforma. */
export default async function OrganizationsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  await requireRole('PLATFORM_ADMIN');
  const query = listQueryFrom(await searchParams);
  const data = await api.get<Paginated<OrganizationRow>>(`/platform/organizations${toQueryString(query)}`);

  return (
    <div>
      <PageHeader title="Organizações" description="Cada Organização tem catálogo, stock e utilizadores totalmente separados" />
      <Card>
        <div className="p-4">
          <ListFilters
            placeholder="Pesquisar por código, nome ou NIF"
            selects={[{ name: 'status', label: 'Todos os estados', options: [{ value: 'ACTIVE', label: 'Ativas' }, { value: 'INACTIVE', label: 'Inativas' }] }]}
          />
        </div>
        <div className="px-4">
          {data.items.length === 0 ? <EmptyState title="Sem Organizações" /> : null}
        </div>
        <div className="px-4 pb-2">
          <OrganizationManager organizations={data.items} />
        </div>
        <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
      </Card>
    </div>
  );
}
