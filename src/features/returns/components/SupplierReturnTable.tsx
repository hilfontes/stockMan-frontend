import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { RECEIPT_ROUTES } from '@/features/receipts/routes';
import { formatDate, formatMoney, formatQuantity } from '@/lib/utils';
import { RESOLUTION_LABEL, RETURN_REASON_LABEL } from '../labels';
import { RETURN_ROUTES } from '../routes';
import type { SupplierReturnAction, SupplierReturnListRow } from '../types';
import { ReturnStatusBadge } from './ReturnStatusBadge';

const PRIMARY: { action: SupplierReturnAction; label: string }[] = [
  { action: 'APPROVE', label: 'Aprovar' },
  { action: 'SHIP', label: 'Expedir' },
  { action: 'SUBMIT', label: 'Submeter' },
];

/** UC-T10 — lista de devoluções a fornecedor com a próxima ação. */
export function SupplierReturnTable({ rows, currency }: { rows: SupplierReturnListRow[]; currency: string }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Devolução</TH>
          <TH>Fornecedor</TH>
          <TH>Ponto de stock</TH>
          <TH>Motivo</TH>
          <TH>Estado</TH>
          <TH className="text-right">Linhas</TH>
          <TH className="text-right">Quantidade</TH>
          <TH className="text-right">Valor</TH>
          <TH>Criada</TH>
          <TH className="text-right">Ação</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((r) => {
          const primary = PRIMARY.find((p) => r.actions.includes(p.action));
          return (
            <TR key={r.id}>
              <TD>
                <Link href={RETURN_ROUTES.detail(r.id)} className="font-medium whitespace-nowrap hover:text-link hover:underline">
                  {r.number ?? 'Rascunho'}
                </Link>
                {r.receipt && (
                  <p className="text-xs whitespace-nowrap text-muted">
                    Receção{' '}
                    <Link href={RECEIPT_ROUTES.detail(r.receipt.id)} className="hover:text-link hover:underline">
                      {r.receipt.number ?? '—'}
                    </Link>
                  </p>
                )}
              </TD>
              <TD>{r.supplier.name}</TD>
              <TD>
                {r.stockPoint.name}
                <p className="text-xs text-muted">{r.stockPoint.businessUnitName}</p>
              </TD>
              <TD className="whitespace-nowrap">{RETURN_REASON_LABEL[r.reason]}</TD>
              <TD>
                <div className="flex flex-col items-start gap-1">
                  <ReturnStatusBadge status={r.status} />
                  {r.status === 'SHIPPED' &&
                    (r.resolution ? <span className="text-xs text-muted">{RESOLUTION_LABEL[r.resolution]}</span> : <Badge tone="low">Sem resolução</Badge>)}
                </div>
              </TD>
              <TD className="text-right tabular-nums">{r.lineCount}</TD>
              <TD className="text-right tabular-nums">{formatQuantity(r.totalQty)}</TD>
              <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(r.totalValue, currency)}</TD>
              <TD className="whitespace-nowrap">
                {formatDate(r.createdAt)}
                <p className="text-xs text-muted">{r.createdBy.name}</p>
              </TD>
              <TD className="text-right">
                <Link href={RETURN_ROUTES.detail(r.id)} className={buttonVariants({ size: 'sm', variant: primary ? 'primary' : 'secondary' })}>
                  {primary?.label ?? 'Ver'}
                </Link>
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
