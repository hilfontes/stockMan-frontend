import { type NextRequest } from 'next/server';
import { ALERT_STATUS_LABEL, DOCUMENT_TYPE_LABEL, LEVEL_LABEL } from '@/features/replenishment/labels';
import { alertQueryString, parseAlertFilters } from '@/features/replenishment/queries/get-alerts';
import type { ReplenishmentListResult } from '@/features/replenishment/types';
import { api } from '@/lib/api/client';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession } from '@/lib/auth/session';

const MAX_PAGES = 50;

function csvCell(value: string | number | null): string {
  const text = value === null ? '' : String(value);
  // evita injeção de fórmulas ao abrir no Excel
  const safe = typeof value === 'string' && /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const ORIGIN_KIND: Record<string, string> = { POINT: 'Ponto de stock', SUPPLIER: 'Fornecedor preferencial', NONE: '' };

/** UC-S11 — Exportar os alertas de reposição (CSV com os filtros aplicados). */
export async function GET(request: NextRequest) {
  const filters = parseAlertFilters(Object.fromEntries(request.nextUrl.searchParams));
  const session = await getSession();
  const context = contextParams(await getActiveContext(session));

  const rows: string[] = [
    [
      'UN',
      'Ponto de Stock',
      'SKU',
      'Produto',
      'Categoria',
      'Unidade',
      'Stock',
      'Reservado',
      'Mínimo',
      'Máximo',
      'A Receber',
      'Dias Restantes',
      'Quantidade Sugerida',
      'Tipo de Origem',
      'Origem Sugerida',
      'Nível',
      'Estado do Alerta',
      'Documento',
      'Aberto em',
    ].join(';'),
  ];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await api.get<ReplenishmentListResult>(`/replenishment/alerts${alertQueryString({ ...filters, page, pageSize: 100 }, context)}`);
    for (const r of data.items) {
      rows.push(
        [
          r.stockPoint.businessUnitCode,
          r.stockPoint.name,
          r.product.sku,
          r.product.name,
          r.product.categoryName,
          r.product.unitCode,
          r.quantity,
          r.reserved,
          r.minStock,
          r.maxStock,
          r.incoming,
          r.daysLeft,
          r.suggestedQty,
          ORIGIN_KIND[r.suggestedOrigin.kind] ?? '',
          r.suggestedOrigin.name,
          LEVEL_LABEL[r.level],
          ALERT_STATUS_LABEL[r.status],
          r.document ? `${DOCUMENT_TYPE_LABEL[r.document.type]} ${r.document.number ?? '(rascunho)'}` : null,
          r.openedAt.slice(0, 10),
        ]
          .map(csvCell)
          .join(';'),
      );
    }
    if (page * 100 >= data.total) break;
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(`\uFEFF${rows.join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="reposicao-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
