import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ListFilters } from '@/components/ui/list-filters';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROLE_LABELS } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import { getUsers } from '@/features/admin/queries/get-admin';
import { ORG_ROLES } from '@/features/admin/schemas/admin.schema';
import { USER_STATUS_LABELS } from '@/features/admin/types';
import { requireRole } from '@/lib/auth/session';
import { listQueryFrom } from '@/lib/list-query';
import { formatDateTime, initials, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Utilizadores e Perfis' };

const STATUS_TONE = { ACTIVE: 'ok', PENDING_ACTIVATION: 'info', INACTIVE: 'neutral' } as const;

/** UC-S03 — Utilizadores da Organização / da UN. */
export default async function UsersPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN');
  const data = await getUsers(listQueryFrom(await searchParams, ['businessUnitId', 'role']));

  return (
    <div>
      <PageHeader
        title="Utilizadores e Perfis"
        description="Cada utilizador pertence a uma UN; o Super Admin de UN acede a toda a Organização"
        actions={
          <Link href={`${ROUTES.users}/novo`} className={buttonVariants()}>
            <Plus aria-hidden /> Novo utilizador
          </Link>
        }
      />
      <Card>
        <div className="p-4">
          <ListFilters
            placeholder="Pesquisar por nome ou email"
            selects={[
              { name: 'role', label: 'Todos os perfis', options: ORG_ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] })) },
              ...(session.businessUnits.length > 1
                ? [{ name: 'businessUnitId', label: 'Todas as UN', options: session.businessUnits.map((u) => ({ value: u.id, label: u.name })) }]
                : []),
              {
                name: 'status',
                label: 'Todos os estados',
                options: Object.entries(USER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
              },
            ]}
          />
        </div>
        {data.items.length === 0 ? (
          <EmptyState title="Sem utilizadores para os filtros aplicados" />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Utilizador</TH>
                  <TH>Perfil</TH>
                  <TH>UN</TH>
                  <TH>Pontos</TH>
                  <TH>Último acesso</TH>
                  <TH>Estado</TH>
                </tr>
              </THead>
              <TBody>
                {data.items.map((u) => (
                  <TR key={u.id}>
                    <TD>
                      <Link href={`${ROUTES.users}/${u.id}`} className="flex items-center gap-3">
                        <span className="grid size-8 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-link">{initials(u.name)}</span>
                        <span>
                          <span className="block font-medium hover:text-link hover:underline">{u.name}</span>
                          <span className="block text-xs text-muted">{u.email}</span>
                        </span>
                      </Link>
                    </TD>
                    <TD>{ROLE_LABELS[u.role]}</TD>
                    <TD className="text-muted">{u.businessUnitName ?? 'Todas'}</TD>
                    <TD className="text-muted">{u.allStockPoints ? 'Todos' : `${u.stockPointCount} ponto(s)`}</TD>
                    <TD className="text-muted">{formatDateTime(u.lastLoginAt)}</TD>
                    <TD>
                      <span className="flex flex-wrap gap-1">
                        <Badge tone={STATUS_TONE[u.status]} dot>
                          {USER_STATUS_LABELS[u.status]}
                        </Badge>
                        {u.locked && (
                          <Badge tone="out" dot>
                            Bloqueado
                          </Badge>
                        )}
                        {u.twoFactorEnabled && <Badge tone="info">2FA</Badge>}
                      </span>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
