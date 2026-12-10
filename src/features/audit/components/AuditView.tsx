import 'server-only';
import { Download, FileText } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { api } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { hrefWith, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type { Paginated, Session } from '@/types/api';
import { getAuditCatalog, getAuditEvents, getAuditStats } from '../queries/get-audit';
import { auditQueryParams, parseAuditFilters } from '../schemas/audit-filters.schema';
import type { AuditListResult, AuditMode } from '../types';
import { AuditFilters } from './AuditFilters';
import { AuditKpis } from './AuditKpis';
import { AuditTable } from './AuditTable';
import { LastLogins } from './LastLogins';
import { VerifyIntegrityButton } from './VerifyIntegrityButton';
import { auditBasePath } from './audit-ui';

interface AuditViewProps {
  mode: AuditMode;
  session: Session;
  params: SearchParamsRecord;
}

async function loadEvents(load: () => Promise<AuditListResult>): Promise<{ data: AuditListResult | null; error: string | null }> {
  try {
    return { data: await load(), error: null };
  } catch (error) {
    if (isApiError(error) && [400, 403, 404, 422].includes(error.status)) return { data: null, error: error.message };
    throw error;
  }
}

/**
 * UC-A05 / regra 7.5 — Trilha de auditoria: indicadores, pesquisa avançada, lista, exportação
 * e verificação de integridade. Usada na Administração (Organização) e na Plataforma.
 */
export async function AuditView({ mode, session, params }: AuditViewProps) {
  const filters = parseAuditFilters(params);
  const role = session.user.role;
  const orgWide = role === 'SUPER_ADMIN' || (role === 'VIEWER' && session.user.permissions.includes('VIEW_ALL_BUSINESS_UNITS'));
  const scope = { businessUnitId: filters.businessUnitId, organizationId: filters.organizationId };

  const [{ data, error }, stats, catalog, organizations] = await Promise.all([
    loadEvents(() => getAuditEvents(filters)),
    getAuditStats(scope).catch(() => null),
    getAuditCatalog(),
    mode === 'platform'
      ? api.get<Paginated<{ id: string; name: string; code: string }>>('/platform/organizations?pageSize=100').catch(() => null)
      : Promise.resolve(null),
  ]);

  const base = auditBasePath(mode);
  const rows = data?.items ?? [];
  const exportQuery = auditQueryParams(filters, false);
  const exportHref = (format: 'CSV' | 'PDF') => `/api/audit/export${toQueryString({ ...exportQuery, format })}`;
  const backQuery = toQueryString(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]))).slice(1);
  const userHref = (userId: string) => hrefWith(base, params, { userId, page: null });

  const firstUser = rows.find((r) => r.user?.id === filters.userId)?.user;
  const chips = [
    ...(filters.userId ? [{ key: 'userId', label: 'Utilizador', value: firstUser?.name ?? firstUser?.email ?? 'Utilizador selecionado' }] : []),
    ...(filters.entityId ? [{ key: 'entityId', label: 'Entidade', value: rows.find((r) => r.entityId === filters.entityId)?.entityName ?? filters.entityId }] : []),
  ];
  const businessUnits = mode === 'organization' && orgWide ? session.businessUnits.map((u) => ({ id: u.id, name: `${u.name} (${u.code})` })) : undefined;
  const scopeLabel =
    mode === 'platform'
      ? 'Eventos da plataforma e de autenticação, conta e segurança de todas as Organizações'
      : orgWide
        ? `Eventos de toda a Organização${session.organization ? ` ${session.organization.name}` : ''}`
        : `Eventos da sua Unidade de Negócio${session.businessUnits[0] ? ` (${session.businessUnits[0].name})` : ''}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'platform' ? 'Auditoria da Plataforma' : 'Auditoria'}
        description={`Registo imutável de eventos · ${scopeLabel}`}
        actions={
          <>
            <a href={exportHref('CSV')} className={buttonVariants({ variant: 'secondary' })} download>
              <Download aria-hidden /> Exportar CSV
            </a>
            <a href={exportHref('PDF')} className={buttonVariants({ variant: 'secondary' })} download title={`Até ${catalog.exportLimits.PDF.toLocaleString('pt-PT')} registos`}>
              <FileText aria-hidden /> Exportar PDF
            </a>
            {(role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN') && <VerifyIntegrityButton detailBase={base} />}
          </>
        }
      />

      {stats && <AuditKpis stats={stats} timeZone={catalog.timeZone} hrefFor={(changes) => hrefWith(base, {}, { ...changes, ...(filters.businessUnitId ? { businessUnitId: filters.businessUnitId } : {}) })} />}

      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <Card className="min-w-0">
          <div className="p-4">
            <AuditFilters
              from={filters.from}
              to={filters.to}
              catalog={catalog}
              businessUnits={businessUnits}
              organizations={organizations?.items.map((o) => ({ id: o.id, name: `${o.name} (${o.code})` }))}
              chips={chips}
            />
            {error && (
              <Alert tone="error" className="mt-3">
                {error}
              </Alert>
            )}
          </div>
          {!data || rows.length === 0 ? (
            <EmptyState
              title="Sem eventos para os filtros aplicados"
              description="Alargue o período ou remova alguns filtros."
              action={
                <Link href={base} className={buttonVariants({ variant: 'secondary' })}>
                  Limpar filtros
                </Link>
              }
            />
          ) : (
            <>
              <AuditTable rows={rows} mode={mode} timeZone={catalog.timeZone} userHref={userHref} backQuery={backQuery} />
              <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
            </>
          )}
        </Card>
        {stats && (
          <div className="space-y-5">
            <LastLogins logins={stats.lastLogins} timeZone={catalog.timeZone} userHref={userHref} showAll={hrefWith(base, {}, { action: 'LOGIN_SUCCEEDED' })} />
          </div>
        )}
      </div>
    </div>
  );
}
