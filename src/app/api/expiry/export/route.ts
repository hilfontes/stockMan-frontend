import { type NextRequest } from 'next/server';
import { expiryQueryString, parseExpiryFilters } from '@/features/expiry/queries/get-expiry-lots';
import type { ExpiryLotsResult } from '@/features/expiry/types';
import { api } from '@/lib/api/client';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession } from '@/lib/auth/session';

const MAX_PAGES = 100;

function csvCell(value: string | number | null): string {
  const text = value === null ? '' : String(value);
  // evita injeção de fórmulas ao abrir no Excel
  const safe = typeof value === 'string' && /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const STATE_LABEL = { EXPIRED: 'Expirado', EXPIRING: 'A expirar', OK: 'Dentro da validade' } as const;

/** UC-S11 Validades — Exportar os lotes (CSV com o separador e filtros aplicados). */
export async function GET(request: NextRequest) {
  const filters = parseExpiryFilters(Object.fromEntries(request.nextUrl.searchParams));
  const session = await getSession();
  const context = contextParams(await getActiveContext(session));

  const rows: string[] = [
    ['UN', 'Ponto', 'SKU', 'Produto', 'Categoria', 'Unidade', 'Lote', 'Validade', 'Dias para expirar', 'Estado', 'Quantidade', 'Custo unitário', 'Valor', 'Em promoção'].join(';'),
  ];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await api.get<ExpiryLotsResult>(`/expiry/lots${expiryQueryString({ ...filters, page, pageSize: 100 }, context)}`);
    for (const r of data.items) {
      rows.push(
        [
          r.businessUnit.code,
          r.stockPoint.name,
          r.product.sku,
          r.product.name,
          r.product.categoryName,
          r.product.unitCode,
          r.lotNumber,
          r.expiryDate.slice(0, 10),
          r.daysToExpire,
          STATE_LABEL[r.state],
          r.quantity,
          r.product.costPrice,
          r.value,
          r.onPromotion ? 'Sim' : 'Não',
        ]
          .map(csvCell)
          .join(';'),
      );
    }
    if (page * 100 >= data.total) break;
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${rows.join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="validades-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
