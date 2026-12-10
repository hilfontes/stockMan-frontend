import { type NextRequest } from 'next/server';
import { getMovements } from '@/features/movements/queries/get-movements';
import { parseMovementFilters } from '@/features/movements/schemas/movement-filters.schema';
import { movementTypeLabel } from '@/features/movements/types';
import { isApiError } from '@/lib/api/errors';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession } from '@/lib/auth/session';

const PAGE_SIZE = 500;
const MAX_PAGES = 50;

function csvCell(value: string | number | null): string {
  const text = value === null ? '' : String(value);
  // evita injeção de fórmulas ao abrir no Excel
  const safe = typeof value === 'string' && /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** "AAAA-MM-DD HH:mm" (hora local do servidor, como no ecrã). */
function csvDateTime(value: string): string {
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** UC-S10 — Exportar movimentos (CSV com os filtros aplicados, separador ";" para Excel PT). */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (session.user.role === 'PLATFORM_ADMIN') return new Response('Sem acesso', { status: 403 });
  const filters = parseMovementFilters(Object.fromEntries(request.nextUrl.searchParams));
  const context = contextParams(await getActiveContext(session));

  const rows: string[] = [
    [
      'Data/Hora',
      'Unidade de Negócio',
      'Ponto de Stock',
      'SKU',
      'Produto',
      'Unidade',
      'Lote',
      'Validade',
      'Tipo',
      'Documento',
      'Entrada',
      'Saída',
      'Saldo após',
      'Custo unitário',
      'Valor',
      'Utilizador',
      'Observações',
    ].join(';'),
  ];
  try {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const data = await getMovements({ ...filters, page, pageSize: PAGE_SIZE }, context);
      for (const m of data.items) {
        rows.push(
          [
            csvDateTime(m.createdAt),
            m.businessUnitName,
            m.stockPointName,
            m.sku,
            m.productName,
            m.unitCode,
            m.lotNumber,
            m.expiryDate ? m.expiryDate.slice(0, 10) : null,
            movementTypeLabel(m.type),
            m.documentNumber,
            m.direction === 'IN' ? m.quantity : null,
            m.direction === 'OUT' ? m.quantity : null,
            m.balanceAfter,
            m.unitCost,
            m.value,
            m.userName,
            m.notes,
          ]
            .map(csvCell)
            .join(';'),
        );
      }
      if (page * PAGE_SIZE >= data.total) break;
    }
  } catch (error) {
    if (isApiError(error) && [400, 403, 422].includes(error.status)) return new Response(error.message, { status: error.status });
    throw error;
  }

  return new Response(`﻿${rows.join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="movimentos-${filters.from}-a-${filters.to}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
