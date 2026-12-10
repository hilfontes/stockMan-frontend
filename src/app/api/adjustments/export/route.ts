import { type NextRequest } from 'next/server';
import { DIRECTION_SHORT, STATUS_LABEL, reasonText } from '@/features/adjustments/labels';
import { adjustmentQueryString, parseAdjustmentFilters } from '@/features/adjustments/queries/get-adjustments';
import type { AdjustmentListResult } from '@/features/adjustments/types';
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

/** UC-S09 — Exportar a lista de ajustes (CSV com os filtros aplicados). */
export async function GET(request: NextRequest) {
  const filters = parseAdjustmentFilters(Object.fromEntries(request.nextUrl.searchParams));
  const session = await getSession();
  const context = contextParams(await getActiveContext(session));

  const rows: string[] = [
    ['Ajuste', 'Estado', 'Automático', 'Tipo', 'Motivo', 'UN', 'Ponto', 'Linhas', 'Quantidade', 'Valor', 'Criado em', 'Criado por', 'Submetido em', 'Aprovado em', 'Rejeitado em'].join(';'),
  ];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await api.get<AdjustmentListResult>(`/adjustments${adjustmentQueryString({ ...filters, page, pageSize: 100 }, context)}`);
    for (const r of data.items) {
      rows.push(
        [
          r.number ?? 'Rascunho',
          STATUS_LABEL[r.status],
          r.autoApproved ? 'Sim' : 'Não',
          DIRECTION_SHORT[r.direction],
          reasonText(r.reason, r.reasonDescription),
          r.stockPoint.businessUnitName,
          r.stockPoint.name,
          r.lineCount,
          r.totalQty,
          r.totalValue,
          day(r.createdAt),
          r.createdBy.name,
          day(r.submittedAt),
          day(r.approvedAt),
          day(r.rejectedAt),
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
      'Content-Disposition': `attachment; filename="ajustes-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
