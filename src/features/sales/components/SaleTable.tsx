import Link from 'next/link';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { cn, formatDateTime, formatMoney } from '@/lib/utils';
import { PAYMENT_LABEL } from '../labels';
import { SALE_ROUTES } from '../routes';
import type { SaleListRow } from '../types';
import { SaleStatusBadge } from './SaleBadges';

/** UC-S16 — lista de vendas. */
export function SaleTable({ rows, currency }: { rows: SaleListRow[]; currency: string }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Venda</TH>
          <TH>Data</TH>
          <TH>Ponto de venda</TH>
          <TH>Cliente</TH>
          <TH>Pagamento</TH>
          <TH>Estado</TH>
          <TH>Fatura</TH>
          <TH className="text-right">IVA</TH>
          <TH className="text-right">Total</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((r) => (
          <TR key={r.id}>
            <TD>
              <Link href={SALE_ROUTES.detail(r.id)} className="font-medium whitespace-nowrap hover:text-link hover:underline">
                {r.number}
              </Link>
              <p className="text-xs text-muted">{r.lineCount} produto(s)</p>
            </TD>
            <TD className="whitespace-nowrap">
              {formatDateTime(r.createdAt)}
              <p className="text-xs text-muted">{r.createdBy.name}</p>
            </TD>
            <TD className="whitespace-nowrap">{r.stockPoint.name}</TD>
            <TD>
              {r.customerName}
              {r.customerNif && <p className="text-xs text-muted">NIF {r.customerNif}</p>}
            </TD>
            <TD className="whitespace-nowrap">{PAYMENT_LABEL[r.paymentMethod]}</TD>
            <TD>
              <SaleStatusBadge status={r.status} />
            </TD>
            <TD className="font-mono text-xs">{r.fiscalDocumentNumber ?? <span className="text-muted">—</span>}</TD>
            <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(r.taxTotal, currency, 2)}</TD>
            <TD className={cn('text-right font-medium whitespace-nowrap tabular-nums', r.status === 'CANCELLED' && 'text-muted line-through')}>
              {formatMoney(r.total, currency, 2)}
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
