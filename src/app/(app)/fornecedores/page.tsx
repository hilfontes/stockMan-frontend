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
import { getSuppliers } from '@/features/suppliers/queries/get-suppliers';
import { canManageSuppliers } from '@/features/suppliers/types';
import { requireRole } from '@/lib/auth/session';
import { listQueryFrom } from '@/lib/list-query';
import { formatDate, formatNumber, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Fornecedores' };

/** UC-S14 — Fornecedores da Organização. */
export default async function SuppliersPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR', 'VIEWER');
  const query = listQueryFrom(await searchParams);
  const data = await getSuppliers({
    search: typeof query.search === 'string' ? query.search : undefined,
    status: query.status === 'ACTIVE' || query.status === 'INACTIVE' ? query.status : undefined,
    page: query.page,
    pageSize: query.pageSize,
  });
  const canManage = canManageSuppliers(session);

  return (
    <div>
      <PageHeader
        title="Fornecedores"
        description={`${data.total} fornecedor(es) de ${session.organization?.name ?? ''}`}
        actions={
          canManage && (
            <Link href={`${ROUTES.suppliers}/novo`} className={buttonVariants()}>
              <Plus aria-hidden /> Novo Fornecedor
            </Link>
          )
        }
      />
      <Card>
        <div className="p-4">
          <ListFilters
            placeholder="Pesquisar por nome, código ou NIF"
            selects={[
              {
                name: 'status',
                label: 'Todos os estados',
                options: [
                  { value: 'ACTIVE', label: 'Ativos' },
                  { value: 'INACTIVE', label: 'Inativos' },
                ],
              },
            ]}
          />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            title="Sem fornecedores para os filtros aplicados"
            action={
              canManage && (
                <Link href={`${ROUTES.suppliers}/novo`} className={buttonVariants({ variant: 'secondary' })}>
                  <Plus aria-hidden /> Novo Fornecedor
                </Link>
              )
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Código</TH>
                  <TH>Nome</TH>
                  <TH>NIF</TH>
                  <TH>Contacto</TH>
                  <TH>Telefone</TH>
                  <TH>Email</TH>
                  <TH className="text-right">Nº de Produtos</TH>
                  <TH>Última Receção</TH>
                  <TH>Estado</TH>
                </tr>
              </THead>
              <TBody>
                {data.items.map((s) => (
                  <TR key={s.id}>
                    <TD className="font-mono text-xs">{s.code}</TD>
                    <TD>
                      <Link href={`${ROUTES.suppliers}/${s.id}`} className="font-medium hover:text-link hover:underline">
                        {s.name}
                      </Link>
                    </TD>
                    <TD className="font-mono text-xs">{s.nif}</TD>
                    <TD className="text-muted">{s.contactName ?? '—'}</TD>
                    <TD className="whitespace-nowrap text-muted">{s.phone ?? '—'}</TD>
                    <TD className="text-muted">
                      {s.email ? (
                        <a href={`mailto:${s.email}`} className="hover:text-link hover:underline">
                          {s.email}
                        </a>
                      ) : (
                        '—'
                      )}
                    </TD>
                    <TD className="text-right tabular-nums">{formatNumber(s.productCount)}</TD>
                    <TD className="whitespace-nowrap">{s.lastReceiptAt ? formatDate(s.lastReceiptAt) : <span className="text-muted">—</span>}</TD>
                    <TD>{s.status === 'ACTIVE' ? <Badge tone="ok" dot>Ativo</Badge> : <Badge dot>Inativo</Badge>}</TD>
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
