import { type NextRequest } from 'next/server';
import { STATUS_LABEL } from '@/features/requisitions/labels';
import { parseRequisitionFilters, requisitionQueryString } from '@/features/requisitions/queries/get-requisitions';
import type { RequisitionListResult } from '@/features/requisitions/types';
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

/** UC-T09 — Exportar requisições (CSV com os filtros aplicados). */
export async function GET(request: NextRequest) {
  const filters = parseRequisitionFilters(Object.fromEntries(request.nextUrl.searchParams));
  const session = await getSession();
  const context = contextParams(await getActiveContext(session));

  const rows: string[] = [
    [
      'Requisição',
      'Estado',
      'Saldo em Aberto',
      'Prioridade',
      'UN Requisitante',
      'Ponto Requisitante',
      'UN Fornecedora',
      'Ponto Fornecedor',
      'Linhas',
      'Qtd Pedida',
      'Qtd Atendida',
      'Qtd Fechada',
      'Qtd por Atender',
      'Remessas',
      'Necessário até',
      'Criada em',
      'Criada por',
      'Submetida em',
    ].join(';'),
  ];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await api.get<RequisitionListResult>(`/requisitions${requisitionQueryString({ ...filters, page, pageSize: 100 }, context)}`);
    for (const r of data.items) {
      rows.push(
        [
          r.number ?? 'Rascunho',
          STATUS_LABEL[r.status],
          r.balanceOpen ? 'Sim' : 'Não',
          r.priority === 'URGENT' ? 'Urgente' : 'Normal',
          r.requesting.businessUnitCode,
          r.requesting.name,
          r.supplying.businessUnitCode,
          r.supplying.name,
          r.lineCount,
          r.requestedQty,
          r.fulfilledQty,
          r.closedQty,
          r.remainingQty,
          r.transferCount,
          r.neededBy?.slice(0, 10) ?? null,
          r.createdAt.slice(0, 10),
          r.createdBy?.name ?? null,
          r.submittedAt?.slice(0, 10) ?? null,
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
      'Content-Disposition': `attachment; filename="requisicoes-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
