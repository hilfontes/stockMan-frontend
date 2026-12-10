import { type NextRequest } from 'next/server';
import { RESOLUTION_LABEL, RETURN_REASON_LABEL, RETURN_STATUS_LABEL } from '@/features/returns/labels';
import { parseSupplierReturnFilters, supplierReturnQueryString } from '@/features/returns/queries/get-returns';
import type { SupplierReturnListResult } from '@/features/returns/types';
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

const day = (value: string | null) => (value ? value.slice(0, 10) : null);

/** UC-T10 — Exportar a lista de devoluções a fornecedor (CSV com os filtros aplicados). */
export async function GET(request: NextRequest) {
  const filters = parseSupplierReturnFilters(Object.fromEntries(request.nextUrl.searchParams));
  const session = await getSession();
  const context = contextParams(await getActiveContext(session));

  const rows: string[] = [
    ['Devolução', 'Estado', 'Motivo', 'Fornecedor', 'Cód. Fornecedor', 'UN', 'Ponto de stock', 'Receção original', 'Linhas', 'Quantidade', 'Valor', 'Resolução', 'Criada em', 'Criada por', 'Saída em'].join(';'),
  ];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await api.get<SupplierReturnListResult>(`/returns${supplierReturnQueryString({ ...filters, page, pageSize: 100 }, context)}`);
    for (const r of data.items) {
      rows.push(
        [
          r.number ?? 'Rascunho',
          RETURN_STATUS_LABEL[r.status],
          RETURN_REASON_LABEL[r.reason],
          r.supplier.name,
          r.supplier.code,
          r.stockPoint.businessUnitName,
          r.stockPoint.name,
          r.receipt?.number ?? null,
          r.lineCount,
          r.totalQty,
          r.totalValue,
          r.resolution ? RESOLUTION_LABEL[r.resolution] : null,
          day(r.createdAt),
          r.createdBy.name,
          day(r.shippedAt),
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
      'Content-Disposition': `attachment; filename="devolucoes-fornecedor-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
