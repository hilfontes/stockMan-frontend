import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatDate, formatDateTime, formatMoney, formatQuantity } from '@/lib/utils';
import { movementDocumentHref, movementTypeLabel, movementTypeTone, type MovementRow } from '../types';

interface MovementsTableProps {
  rows: MovementRow[];
  currency: string;
  /** Link para filtrar pelo utilizador que registou o movimento. */
  userHref: (userId: string) => string;
}

/** UC-S10 — Lista de movimentos / Kardex (entradas a verde, saídas a vermelho). */
export function MovementsTable({ rows, currency, userHref }: MovementsTableProps) {
  return (
    <Table>
      <caption className="sr-only">Movimentos de stock</caption>
      <THead>
        <tr>
          <TH>Data/Hora</TH>
          <TH>Ponto de Stock</TH>
          <TH>Produto</TH>
          <TH>Lote / Validade</TH>
          <TH>Tipo</TH>
          <TH>Documento</TH>
          <TH className="text-right">Entrada</TH>
          <TH className="text-right">Saída</TH>
          <TH className="text-right">Saldo após</TH>
          <TH className="text-right">Custo unit.</TH>
          <TH className="text-right">Valor</TH>
          <TH>Utilizador</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((m) => {
          const documentHref = movementDocumentHref(m.documentType, m.documentId, m.documentNumber);
          return (
            <TR key={m.id}>
              <TD className="whitespace-nowrap tabular-nums">{formatDateTime(m.createdAt)}</TD>
              <TD>
                <p className="font-medium whitespace-nowrap">{m.stockPointName}</p>
                <p className="text-xs text-muted">{m.businessUnitName}</p>
              </TD>
              <TD className="min-w-48">
                <p className="font-medium">{m.productName}</p>
                <p className="font-mono text-xs text-muted">{m.sku}</p>
              </TD>
              <TD className="whitespace-nowrap">
                {m.lotNumber ? (
                  <>
                    <p className="font-mono text-xs">{m.lotNumber}</p>
                    <p className="text-xs text-muted">{formatDate(m.expiryDate)}</p>
                  </>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </TD>
              <TD>
                <Badge tone={movementTypeTone(m.type)}>{movementTypeLabel(m.type)}</Badge>
              </TD>
              <TD className="font-mono text-xs whitespace-nowrap" title={m.notes ?? undefined}>
                {documentHref && m.documentNumber ? (
                  <Link href={documentHref} className="text-link hover:underline">
                    {m.documentNumber}
                  </Link>
                ) : (
                  (m.documentNumber ?? <span className="text-muted">—</span>)
                )}
                {m.notes && <p className="max-w-56 truncate font-sans text-xs text-muted">{m.notes}</p>}
              </TD>
              <TD className="text-right font-medium text-status-ok tabular-nums">
                {m.direction === 'IN' ? `+${formatQuantity(m.quantity)}` : ''}
              </TD>
              <TD className="text-right font-medium text-status-out tabular-nums">
                {m.direction === 'OUT' ? `−${formatQuantity(m.quantity)}` : ''}
              </TD>
              <TD className="text-right tabular-nums">
                {formatQuantity(m.balanceAfter)} <span className="text-xs text-muted">{m.unitCode}</span>
              </TD>
              <TD className="text-right whitespace-nowrap tabular-nums">{m.unitCost === null ? '—' : formatMoney(m.unitCost, currency, 2)}</TD>
              <TD className="text-right whitespace-nowrap tabular-nums">{m.value === null ? '—' : formatMoney(m.value, currency, 2)}</TD>
              <TD className="whitespace-nowrap">
                {m.userId && m.userName ? (
                  <Link href={userHref(m.userId)} className="hover:text-link hover:underline" title="Filtrar por este utilizador">
                    {m.userName}
                  </Link>
                ) : (
                  <span className="text-muted">{m.userName ?? '—'}</span>
                )}
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
