import { type NextRequest } from 'next/server';
import { STATUS_LABEL, TYPE_LABEL } from '@/features/transfers/labels';
import { parseTransferFilters, transferQueryString } from '@/features/transfers/queries/get-transfers';
import type { TransferListResult } from '@/features/transfers/types';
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

/** UC-T01 — Exportar a lista de remessas (CSV com os filtros aplicados). */
export async function GET(request: NextRequest) {
  const filters = parseTransferFilters(Object.fromEntries(request.nextUrl.searchParams));
  const session = await getSession();
  const context = contextParams(await getActiveContext(session));

  const rows: string[] = [
    ['Remessa', 'Tipo', 'Prioridade', 'Estado', 'Em atraso', 'UN Origem', 'Origem', 'UN Destino', 'Destino', 'Linhas', 'Quantidade', 'Valor', 'Criada em', 'Criada por', 'Expedida em', 'Chegada prevista'].join(';'),
  ];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await api.get<TransferListResult>(`/transfers${transferQueryString({ ...filters, page, pageSize: 100 }, context)}`);
    for (const r of data.items) {
      rows.push(
        [
          r.number ?? 'Rascunho',
          TYPE_LABEL[r.type],
          r.priority === 'URGENT' ? 'Urgente' : 'Normal',
          STATUS_LABEL[r.status],
          r.overdue ? 'Sim' : 'Não',
          r.origin.businessUnitCode,
          r.origin.name,
          r.destination.businessUnitCode,
          r.destination.name,
          r.lineCount,
          r.totalQty,
          r.totalValue,
          day(r.createdAt),
          r.createdBy.name,
          day(r.shippedAt),
          day(r.expectedArrivalDate),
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
      'Content-Disposition': `attachment; filename="remessas-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
