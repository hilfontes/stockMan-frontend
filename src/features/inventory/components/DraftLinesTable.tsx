import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatDate, formatQuantity } from '@/lib/utils';
import type { InventoryDetail } from '../types';

/** Passo 3 — linhas a contar (rascunho, cancelado ou consulta durante a contagem). */
export function DraftLinesTable({ detail, title = 'Linhas a contar' }: { detail: InventoryDetail; title?: string }) {
  const showCounts = detail.inventory.status !== 'DRAFT';
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle>{title}</CardTitle>
        <span className="text-sm text-muted">{detail.lines.length} linha(s)</span>
      </CardHeader>
      <Table>
        <THead>
          <tr>
            <TH className="w-10">#</TH>
            <TH>Produto</TH>
            <TH>Categoria</TH>
            <TH>Lote / Validade</TH>
            {showCounts && detail.systemVisible && <TH className="text-right">Sistema</TH>}
            {showCounts && <TH className="text-right">Contado</TH>}
          </tr>
        </THead>
        <TBody>
          {detail.lines.map((l) => (
            <TR key={l.id}>
              <TD className="text-muted tabular-nums">{l.lineNo}</TD>
              <TD>
                <p className="font-medium">{l.product.name}</p>
                <p className="font-mono text-xs text-muted">{l.product.sku}</p>
                {l.unexpected && (
                  <Badge tone="excess" className="mt-1">
                    Não previsto
                  </Badge>
                )}
              </TD>
              <TD>{l.product.categoryName}</TD>
              <TD className="whitespace-nowrap">{l.lotNumber ? `${l.lotNumber} · ${formatDate(l.expiryDate)}` : l.product.tracksExpiry ? 'Sem lote' : '—'}</TD>
              {showCounts && detail.systemVisible && <TD className="text-right tabular-nums">{l.systemQty === null ? '—' : formatQuantity(l.systemQty)}</TD>}
              {showCounts && <TD className="text-right tabular-nums">{l.countedQty === null ? '—' : formatQuantity(l.countedQty)}</TD>}
            </TR>
          ))}
        </TBody>
      </Table>
    </Card>
  );
}
