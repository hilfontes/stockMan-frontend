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
import { ROUTES } from '@/constants/routes';
import { getBusinessUnits } from '@/features/admin/queries/get-admin';
import { requireRole } from '@/lib/auth/session';
import { listQueryFrom } from '@/lib/list-query';
import { formatMoney, formatNumber, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Unidades de Negócio' };

/** UC-S01 — Unidades de Negócio da Organização. */
export default async function BusinessUnitsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN');
  const data = await getBusinessUnits(listQueryFrom(await searchParams));
  const currency = session.organization?.currency ?? 'AOA';

  return (
    <div>
      <PageHeader
        title="Unidades de Negócio"
        description={`Estrutura de ${session.organization?.name ?? ''}`}
        actions={
          session.user.role === 'SUPER_ADMIN' && (
            <Link href={`${ROUTES.businessUnits}/novo`} className={buttonVariants()}>
              <Plus aria-hidden /> Nova UN
            </Link>
          )
        }
      />
      <Card>
        <div className="p-4">
          <ListFilters
            placeholder="Pesquisar por código ou nome"
            selects={[{ name: 'status', label: 'Todos os estados', options: [{ value: 'ACTIVE', label: 'Ativas' }, { value: 'INACTIVE', label: 'Inativas' }] }]}
          />
        </div>
        {data.items.length === 0 ? (
          <EmptyState title="Sem Unidades de Negócio" />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Código</TH>
                  <TH>Nome</TH>
                  <TH>Província</TH>
                  <TH className="text-right">Pontos</TH>
                  <TH className="text-right">Utilizadores</TH>
                  <TH className="text-right">Valor em stock</TH>
                  <TH>Estado</TH>
                </tr>
              </THead>
              <TBody>
                {data.items.map((u) => (
                  <TR key={u.id}>
                    <TD className="font-mono text-xs">{u.code}</TD>
                    <TD>
                      <Link href={`${ROUTES.businessUnits}/${u.id}`} className="font-medium hover:text-link hover:underline">
                        {u.name}
                      </Link>
                    </TD>
                    <TD className="text-muted">{u.province ?? '—'}</TD>
                    <TD className="text-right tabular-nums">{formatNumber(u.stockPointCount)}</TD>
                    <TD className="text-right tabular-nums">{formatNumber(u.userCount)}</TD>
                    <TD className="text-right tabular-nums">{formatMoney(u.stockValue, currency)}</TD>
                    <TD>{u.status === 'ACTIVE' ? <Badge tone="ok" dot>Ativa</Badge> : <Badge dot>Inativa</Badge>}</TD>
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
