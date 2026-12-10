import { History, Lock, ShieldCheck, ShieldOff } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ListFilters } from '@/components/ui/list-filters';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { getSuperAdmins } from '@/features/audit/queries/get-audit';
import type { SuperAdminRow } from '@/features/audit/types';
import { api } from '@/lib/api/client';
import { requireRole } from '@/lib/auth/session';
import { formatDateTime, param, type SearchParamsRecord } from '@/lib/utils';
import type { Paginated } from '@/types/api';

export const metadata: Metadata = { title: 'Super Admins de UN' };

const STATUS: Record<SuperAdminRow['status'], { label: string; tone: 'ok' | 'watch' | 'neutral' }> = {
  ACTIVE: { label: 'Ativo', tone: 'ok' },
  PENDING_ACTIVATION: { label: 'Pendente de ativação', tone: 'watch' },
  INACTIVE: { label: 'Inativo', tone: 'neutral' },
};

/** UC-S15 — Super Admins de UN de todas as Organizações (criação e recuperação em Organizações). */
export default async function SuperAdminsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  await requireRole('PLATFORM_ADMIN');
  const params = await searchParams;
  const page = Math.max(1, Number(param(params, 'page')) || 1);
  const pageSize = [10, 25, 50, 100].includes(Number(param(params, 'pageSize'))) ? Number(param(params, 'pageSize')) : 25;
  const [data, organizations] = await Promise.all([
    getSuperAdmins({
      search: param(params, 'search')?.trim() || undefined,
      organizationId: param(params, 'organizationId') || undefined,
      accountStatus: param(params, 'accountStatus') || undefined,
      page,
      pageSize,
    }),
    api.get<Paginated<{ id: string; code: string; name: string }>>('/platform/organizations?pageSize=100').catch(() => null),
  ]);

  return (
    <div>
      <PageHeader
        title="Super Admins de UN"
        description="Super Admins de cada Organização. Para criar ou recuperar o acesso, use o menu de ações em Organizações."
      />
      <Card>
        <div className="p-4">
          <ListFilters
            placeholder="Pesquisar por nome, email ou Organização"
            selects={[
              {
                name: 'organizationId',
                label: 'Todas as Organizações',
                options: (organizations?.items ?? []).map((o) => ({ value: o.id, label: `${o.name} (${o.code})` })),
              },
              {
                name: 'accountStatus',
                label: 'Todos os estados',
                options: [
                  { value: 'ACTIVE', label: 'Ativos' },
                  { value: 'PENDING_ACTIVATION', label: 'Pendentes de ativação' },
                  { value: 'INACTIVE', label: 'Inativos' },
                  { value: 'LOCKED', label: 'Bloqueados' },
                ],
              },
            ]}
          />
        </div>
        {data.items.length === 0 ? (
          <EmptyState title="Sem Super Admins para os filtros aplicados" />
        ) : (
          <>
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Nome</TH>
                  <TH>Organização</TH>
                  <TH>Estado</TH>
                  <TH>Último acesso</TH>
                  <TH>2FA</TH>
                  <TH>
                    <span className="sr-only">Auditoria</span>
                  </TH>
                </TR>
              </THead>
              <TBody>
                {data.items.map((a) => (
                  <TR key={a.id}>
                    <TD className="max-w-64">
                      <span className="block truncate font-medium">{a.name}</span>
                      <span className="block truncate text-xs text-muted">{a.email}</span>
                    </TD>
                    <TD>
                      <Link href={`${ROUTES.platform.organizations}?search=${encodeURIComponent(a.organization.code)}`} className="text-link hover:underline">
                        {a.organization.name}
                      </Link>
                      <span className="block text-xs text-muted">
                        {a.organization.code}
                        {a.organization.status === 'INACTIVE' ? ' · Organização inativa' : ''}
                      </span>
                    </TD>
                    <TD>
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={STATUS[a.status].tone}>{STATUS[a.status].label}</Badge>
                        {a.locked && (
                          <Badge tone="out" title={a.lockedReason ?? undefined}>
                            <Lock className="size-3" aria-hidden /> Bloqueado
                          </Badge>
                        )}
                      </div>
                    </TD>
                    <TD className="whitespace-nowrap tabular-nums">{a.lastLoginAt ? formatDateTime(a.lastLoginAt) : <span className="text-muted">Nunca</span>}</TD>
                    <TD>
                      {a.twoFactorEnabled ? (
                        <span className="inline-flex items-center gap-1 text-status-ok">
                          <ShieldCheck className="size-4" aria-hidden /> Ativo
                        </span>
                      ) : (
                        <span className={a.organization.requireTwoFactor ? 'inline-flex items-center gap-1 text-status-out' : 'inline-flex items-center gap-1 text-muted'}>
                          <ShieldOff className="size-4" aria-hidden /> {a.organization.requireTwoFactor ? 'Inativo (obrigatório)' : 'Inativo'}
                        </span>
                      )}
                    </TD>
                    <TD className="text-right">
                      <Link
                        href={`${ROUTES.platform.audit}?userId=${a.id}&from=2000-01-01`}
                        className="inline-flex items-center gap-1 text-sm text-link hover:underline"
                        title="Eventos de autenticação, conta e segurança deste Super Admin"
                      >
                        <History className="size-4" aria-hidden /> Auditoria
                      </Link>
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
