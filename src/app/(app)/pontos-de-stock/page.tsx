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
import { getStockPoints } from '@/features/admin/queries/get-admin';
import { STOCK_POINT_TYPE_LABELS } from '@/features/admin/types';
import { getSession, hasRole } from '@/lib/auth/session';
import { listQueryFrom } from '@/lib/list-query';
import { formatMoney, formatNumber, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Pontos de Stock' };

/** UC-S02 — Pontos de Stock com indicadores. */
export default async function StockPointsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await getSession();
  const data = await getStockPoints(listQueryFrom(await searchParams, ['businessUnitId']));
  const currency = session.organization?.currency ?? 'AOA';
  const canManage = hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN');

  return (
    <div>
      <PageHeader
        title="Pontos de Stock"
        description="Armazéns, lojas e depósitos acessíveis, com stock e alertas"
        actions={
          canManage && (
            <Link href={`${ROUTES.stockPoints}/novo`} className={buttonVariants()}>
              <Plus aria-hidden /> Novo Ponto
            </Link>
          )
        }
      />
      <Card>
        <div className="p-4">
          <ListFilters
            placeholder="Pesquisar por código ou nome"
            selects={[
              ...(session.businessUnits.length > 1
                ? [{ name: 'businessUnitId', label: 'Todas as UN', options: session.businessUnits.map((u) => ({ value: u.id, label: u.name })) }]
                : []),
              { name: 'status', label: 'Todos os estados', options: [{ value: 'ACTIVE', label: 'Ativos' }, { value: 'INACTIVE', label: 'Inativos' }] },
            ]}
          />
        </div>
        {data.items.length === 0 ? (
          <EmptyState title="Sem pontos de stock" />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Ponto</TH>
                  <TH>Tipo</TH>
                  <TH>UN</TH>
                  <TH>Localização</TH>
                  <TH className="text-right">Produtos</TH>
                  <TH className="text-right">Stock baixo</TH>
                  <TH className="text-right">Valor</TH>
                  <TH>Estado</TH>
                </tr>
              </THead>
              <TBody>
                {data.items.map((p) => (
                  <TR key={p.id}>
                    <TD>
                      <Link href={`${ROUTES.stockPoints}/${p.id}`} className="font-medium hover:text-link hover:underline">
                        {p.name}
                      </Link>
                      <p className="font-mono text-xs text-muted">{p.code}</p>
                    </TD>
                    <TD>{STOCK_POINT_TYPE_LABELS[p.type]}</TD>
                    <TD className="text-muted">{p.businessUnitName}</TD>
                    <TD className="text-muted">{[p.municipality, p.province].filter(Boolean).join(', ') || '—'}</TD>
                    <TD className="text-right tabular-nums">{formatNumber(p.productCount)}</TD>
                    <TD className="text-right">{p.lowStockCount > 0 ? <Badge tone="low">{formatNumber(p.lowStockCount)}</Badge> : <span className="text-muted">0</span>}</TD>
                    <TD className="text-right tabular-nums">{formatMoney(p.stockValue, currency)}</TD>
                    <TD>{p.status === 'ACTIVE' ? <Badge tone="ok" dot>Ativo</Badge> : <Badge dot>Inativo</Badge>}</TD>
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
