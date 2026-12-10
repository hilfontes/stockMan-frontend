import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ListFilters } from '@/components/ui/list-filters';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { ReceiptStatusBadge } from '@/features/receipts/components/ReceiptStatusBadge';
import { DOCUMENT_TYPE_LABEL, RECEIPT_TAB_LABEL } from '@/features/receipts/labels';
import { getReceipts, getSupplierOptions, parseReceiptFilters } from '@/features/receipts/queries/get-receipts';
import { RECEIPT_ROUTES } from '@/features/receipts/routes';
import type { ReceiptTab } from '@/features/receipts/types';
import { TransferTable } from '@/features/transfers/components/TransferTable';
import { getTransfers, parseTransferFilters } from '@/features/transfers/queries/get-transfers';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession, hasRole } from '@/lib/auth/session';
import { cn, formatDate, formatMoney, formatNumber, formatQuantity, hrefWith, param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Receção' };

const RECEIPT_TABS: ReceiptTab[] = ['ALL', 'EXPECTED', 'IN_PROGRESS', 'PENDING_APPROVAL', 'CONFIRMED', 'CANCELLED'];

/** Receção — remessas a receber (UC-T05) e receções de fornecedor (UC-T08). */
export default async function ReceivingPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const params = await searchParams;
  const session = await getSession();
  if (session.user.role === 'PLATFORM_ADMIN') redirect('/plataforma/organizacoes');
  const context = contextParams(await getActiveContext(session));
  const view = param(params, 'vista') === 'fornecedor' ? 'fornecedor' : 'remessas';
  const currency = session.organization?.currency ?? 'AOA';
  const canRegister = hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR');

  const transferFilters = { ...parseTransferFilters(params), tab: 'ALL' as const, kpi: 'TO_RECEIVE' as const };
  const receiptFilters = parseReceiptFilters(params);
  const [transfers, receipts, suppliers] = await Promise.all([
    getTransfers({ ...transferFilters, ...(view === 'remessas' ? {} : { page: 1, pageSize: 10 }) }, context),
    getReceipts(view === 'fornecedor' ? receiptFilters : { page: 1, pageSize: 10, tab: 'EXPECTED' }, context),
    view === 'fornecedor' ? getSupplierOptions() : Promise.resolve([]),
  ]);
  const viewHref = (v: string) => `${ROUTES.receiving}?vista=${v}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Receção"
        description="Entrada de mercadoria: remessas vindas de outros pontos e receções de fornecedores"
        actions={
          canRegister && (
            <Link href={RECEIPT_ROUTES.new} className={buttonVariants()}>
              <Plus aria-hidden /> Nova Receção de Fornecedor
            </Link>
          )
        }
      />

      <nav aria-label="Tipo de receção" className="flex gap-1 border-b border-border">
        {[
          { key: 'remessas', label: 'Remessas a Receber', count: transfers.kpis.toReceive },
          { key: 'fornecedor', label: 'Receções de Fornecedor', count: view === 'fornecedor' ? receipts.tabs.EXPECTED : receipts.total },
        ].map((t) => (
          <Link
            key={t.key}
            href={viewHref(t.key)}
            aria-current={view === t.key ? 'page' : undefined}
            className={cn(
              '-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium',
              view === t.key ? 'border-primary text-link' : 'border-transparent text-muted hover:text-foreground',
            )}
          >
            {t.label}
            <span className="rounded-full bg-surface-muted px-2 text-xs tabular-nums">{formatNumber(t.count)}</span>
          </Link>
        ))}
      </nav>

      {view === 'remessas' ? (
        <Card>
          {transfers.items.length === 0 ? (
            <EmptyState title="Sem remessas a receber" description="As remessas expedidas para os seus pontos de stock aparecem aqui." />
          ) : (
            <>
              <TransferTable rows={transfers.items} currency={currency} />
              <Pagination total={transfers.total} page={transfers.page} pageSize={transfers.pageSize} />
            </>
          )}
        </Card>
      ) : (
        <Card>
          <div className="space-y-3 p-4">
            <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
              {RECEIPT_TABS.map((tab) => {
                const selected = tab === receiptFilters.tab;
                return (
                  <Link
                    key={tab}
                    href={hrefWith(ROUTES.receiving, params, { tab: tab === 'ALL' ? null : tab, page: null })}
                    aria-current={selected ? 'page' : undefined}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                      selected ? 'border-foreground bg-foreground text-background' : 'border-border bg-surface text-foreground hover:bg-surface-muted',
                    )}
                  >
                    {RECEIPT_TAB_LABEL[tab]}
                    <span className={cn('tabular-nums', selected ? 'text-background/70' : 'text-muted')}>{formatNumber(receipts.tabs[tab] ?? 0)}</span>
                  </Link>
                );
              })}
            </nav>
            <ListFilters
              placeholder="Nº da receção ou documento"
              selects={[{ name: 'supplierId', label: 'Todos os fornecedores', options: suppliers.map((s) => ({ value: s.id, label: s.name })) }]}
            />
          </div>
          {receipts.items.length === 0 ? (
            <EmptyState title="Sem receções para os filtros aplicados" />
          ) : (
            <>
              <Table>
                <THead>
                  <tr>
                    <TH>Receção</TH>
                    <TH>Fornecedor</TH>
                    <TH>Documento</TH>
                    <TH>Ponto de stock</TH>
                    <TH>Estado</TH>
                    <TH className="text-right">Linhas</TH>
                    <TH className="text-right">Quantidade</TH>
                    <TH className="text-right">Valor</TH>
                    <TH>Data</TH>
                  </tr>
                </THead>
                <TBody>
                  {receipts.items.map((r) => (
                    <TR key={r.id}>
                      <TD>
                        <Link href={RECEIPT_ROUTES.detail(r.id)} className="font-medium hover:text-link hover:underline">
                          {r.number ?? (r.status === 'EXPECTED' ? 'Prevista' : 'Por confirmar')}
                        </Link>
                      </TD>
                      <TD>{r.supplier.name}</TD>
                      <TD className="whitespace-nowrap">
                        {r.documentNumber ?? '—'}
                        {r.documentType && <p className="text-xs text-muted">{DOCUMENT_TYPE_LABEL[r.documentType]}</p>}
                      </TD>
                      <TD>
                        {r.stockPoint.name}
                        <p className="text-xs text-muted">{r.stockPoint.businessUnitName}</p>
                      </TD>
                      <TD>
                        <ReceiptStatusBadge status={r.status} />
                      </TD>
                      <TD className="text-right tabular-nums">{r.lineCount}</TD>
                      <TD className="text-right tabular-nums">{formatQuantity(r.totalQty)}</TD>
                      <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(r.totalValue, currency)}</TD>
                      <TD className="whitespace-nowrap">
                        {r.status === 'EXPECTED' ? `Prevista ${formatDate(r.expectedDate)}` : formatDate(r.receivedDate ?? r.createdAt)}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
              <Pagination total={receipts.total} page={receipts.page} pageSize={receipts.pageSize} />
            </>
          )}
        </Card>
      )}
    </div>
  );
}
