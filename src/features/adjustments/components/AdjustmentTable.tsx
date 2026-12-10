import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatDate, formatMoney, formatQuantity } from '@/lib/utils';
import { reasonText } from '../labels';
import { ADJUSTMENT_ROUTES } from '../routes';
import type { AdjustmentListRow } from '../types';
import { AdjustmentStatusBadge, DirectionBadge } from './AdjustmentBadges';

/** UC-S09 — lista de ajustes com a próxima ação do utilizador. */
export function AdjustmentTable({ rows, currency }: { rows: AdjustmentListRow[]; currency: string }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Ajuste</TH>
          <TH>Ponto de stock</TH>
          <TH>Tipo</TH>
          <TH>Motivo</TH>
          <TH>Estado</TH>
          <TH className="text-right">Linhas</TH>
          <TH className="text-right">Quantidade</TH>
          <TH className="text-right">Valor</TH>
          <TH>Criado</TH>
          <TH className="text-right">Ação</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((r) => {
          const primary = r.actions.includes('APPROVE') ? 'Aprovar' : r.actions.includes('EDIT') ? 'Editar' : null;
          return (
            <TR key={r.id}>
              <TD>
                <Link href={ADJUSTMENT_ROUTES.detail(r.id)} className="font-medium hover:text-link hover:underline">
                  {r.number ?? 'Rascunho'}
                </Link>
              </TD>
              <TD>
                <p className="whitespace-nowrap">{r.stockPoint.name}</p>
                <p className="text-xs text-muted">{r.stockPoint.businessUnitName}</p>
              </TD>
              <TD>
                <DirectionBadge direction={r.direction} />
              </TD>
              <TD className="max-w-56 truncate" title={reasonText(r.reason, r.reasonDescription)}>
                {reasonText(r.reason, r.reasonDescription)}
              </TD>
              <TD>
                <AdjustmentStatusBadge status={r.status} autoApproved={r.autoApproved} />
              </TD>
              <TD className="text-right tabular-nums">{r.lineCount}</TD>
              <TD className="text-right tabular-nums">{formatQuantity(r.totalQty)}</TD>
              <TD className="text-right whitespace-nowrap tabular-nums">{formatMoney(r.totalValue, currency)}</TD>
              <TD className="whitespace-nowrap">
                {formatDate(r.createdAt)}
                <p className="text-xs text-muted">{r.createdBy.name}</p>
              </TD>
              <TD className="text-right">
                <Link
                  href={primary === 'Editar' ? ADJUSTMENT_ROUTES.edit(r.id) : ADJUSTMENT_ROUTES.detail(r.id)}
                  className={buttonVariants({ variant: primary ? 'primary' : 'secondary', size: 'sm' })}
                >
                  {primary ?? 'Ver'}
                </Link>
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
