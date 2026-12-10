import { type NextRequest } from 'next/server';
import { api } from '@/lib/api/client';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession } from '@/lib/auth/session';
import { parseStockFilters } from '@/features/stock/schemas/stock-filters.schema';
import { stockQueryParams } from '@/features/stock/queries/get-stock';
import type { StockListResult, StockStatus } from '@/features/dashboard/types';
import { toQueryString } from '@/lib/utils';

const STATUS_LABEL: Record<StockStatus, string> = {
  OK: 'Em Stock',
  LOW: 'Stock Baixo',
  OUT: 'Sem Stock',
  EXCESS: 'Excesso',
  WATCH: 'Em Observação',
};
const MAX_PAGES = 50;

function csvCell(value: string | number | null): string {
  const text = value === null ? '' : String(value);
  // evita injeção de fórmulas ao abrir no Excel
  const safe = typeof value === 'string' && /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** UC-S06 — Exportar (CSV com os filtros aplicados, separador ";" para Excel PT). */
export async function GET(request: NextRequest) {
  const filters = parseStockFilters(Object.fromEntries(request.nextUrl.searchParams));
  const session = await getSession();
  const context = await getActiveContext(session);
  const base = stockQueryParams({ ...filters, pageSize: 100 }, contextParams(context));

  const rows: string[] = [
    ['SKU', 'Produto', 'Categoria', 'Unidade', 'A Receber', 'Stock', 'Reservado', 'Mínimo', 'Máximo', 'Estado', 'Preço de custo', 'Valor'].join(';'),
  ];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await api.get<StockListResult>(`/stock${toQueryString({ ...base, page })}`);
    for (const r of data.items) {
      rows.push(
        [r.sku, r.name, r.categoryName, r.unitCode, r.incoming, r.quantity, r.reserved, r.minStock, r.maxStock, STATUS_LABEL[r.status], r.costPrice, r.value]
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
      'Content-Disposition': `attachment; filename="stock-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
