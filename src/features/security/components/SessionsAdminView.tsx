import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ListFilters } from '@/components/ui/list-filters';
import { Pagination } from '@/components/ui/pagination';
import { api } from '@/lib/api/client';
import { listQueryFrom } from '@/lib/list-query';
import { toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type { Paginated, Session } from '@/types/api';
import type { ActiveSession, LockedUser } from '../types';
import { ActiveSessionsTable } from './ActiveSessionsTable';
import { LockedUsersTable } from './LockedUsersTable';

/** Sessões ativas (UC-A03 4) + contas bloqueadas (UC-A04) no âmbito do administrador. */
export async function SessionsAdminView({ session, searchParams, platform }: { session: Session; searchParams: SearchParamsRecord; platform?: boolean }) {
  const query = listQueryFrom(searchParams, ['businessUnitId']);
  const [sessions, locked] = await Promise.all([
    api.get<Paginated<ActiveSession>>(
      `/sessions${toQueryString({ search: query.search, businessUnitId: query.businessUnitId, page: query.page, pageSize: query.pageSize })}`,
    ),
    api.get<LockedUser[]>('/security/locked-users'),
  ]);
  const idleMinutes = session.security?.idleMinutes;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sessões ativas"
        description={
          platform
            ? 'Todas as sessões abertas na plataforma. Terminar uma sessão devolve o utilizador ao ecrã de login.'
            : `Sessões abertas pelos utilizadores ${session.user.role === 'BU_ADMIN' ? 'da sua UN' : 'da Organização'}. Terminar uma sessão devolve o utilizador ao ecrã de login.`
        }
      />

      {locked.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Contas bloqueadas ({locked.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <LockedUsersTable users={locked} currentUserId={session.user.id} showOrganization={platform} />
          </CardContent>
        </Card>
      )}

      <Card>
        <div className="p-4">
          <ListFilters
            placeholder="Pesquisar por nome ou email"
            selects={
              !platform && session.businessUnits.length > 1
                ? [{ name: 'businessUnitId', label: 'Todas as UN', options: session.businessUnits.map((u) => ({ value: u.id, label: u.name })) }]
                : []
            }
          />
          {idleMinutes && (
            <p className="mt-2 text-xs text-muted">
              Uma sessão é marcada como inativa após {idleMinutes} min sem atividade e termina automaticamente pouco depois.
            </p>
          )}
        </div>
        {sessions.items.length === 0 ? (
          <EmptyState title="Sem sessões ativas para os filtros aplicados" />
        ) : (
          <>
            <ActiveSessionsTable sessions={sessions.items} showOrganization={platform} />
            <Pagination total={sessions.total} page={sessions.page} pageSize={sessions.pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}
