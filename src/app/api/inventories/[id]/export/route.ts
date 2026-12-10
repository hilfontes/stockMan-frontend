import { type NextRequest } from 'next/server';
import { STATUS_LABEL } from '@/features/inventory/labels';
import type { InventoryDetail } from '@/features/inventory/types';
import { api } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function csvCell(value: string | number | null): string {
  // 00-visao-geral 7.7 — separador decimal vírgula (o CSV usa ";" como separador de campos).
  const text = value === null ? '' : typeof value === 'number' ? String(value).replace('.', ',') : value;
  // evita injeção de fórmulas ao abrir no Excel
  const safe = typeof value === 'string' && /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const day = (value: string | null) => (value ? value.slice(0, 10).split('-').reverse().join('/') : null);

/** UC-S08 7 — exportar o apuramento (diferenças) do inventário em CSV. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return new Response('Pedido inválido', { status: 400 });
  let detail: InventoryDetail;
  try {
    detail = await api.get<InventoryDetail>(`/inventories/${id}`);
  } catch (error) {
    if (isApiError(error)) return new Response(error.message, { status: error.status });
    throw error;
  }
  if (!detail.systemVisible) return new Response('O apuramento não está disponível durante a contagem às cegas', { status: 403 });
  const all = request.nextUrl.searchParams.get('todas') === '1';
  const inv = detail.inventory;
  const lines = all ? detail.lines : detail.lines.filter((l) => Math.abs(l.diffQty ?? 0) > 1e-9);

  const rows: string[] = [
    [
      'Inventário',
      'Estado',
      'Ponto',
      'Linha',
      'SKU',
      'Produto',
      'Categoria',
      'Lote',
      'Validade',
      'Qtd. Sistema',
      'Qtd. Contada',
      'Diferença (un.)',
      'Custo unitário',
      'Diferença (valor)',
      'Diferença (%)',
      'Fora da tolerância',
      'Não previsto',
      'Contado por',
      'Motivo',
      'Ajustado',
    ].join(';'),
  ];
  for (const l of lines) {
    rows.push(
      [
        inv.number,
        STATUS_LABEL[inv.status],
        detail.point.name,
        l.lineNo,
        l.product.sku,
        l.product.name,
        l.product.categoryName,
        l.lotNumber,
        day(l.expiryDate),
        l.systemQty,
        l.countedQty,
        l.diffQty,
        l.unitCost,
        l.diffValue,
        l.diffPct,
        l.flagged ? 'Sim' : 'Não',
        l.unexpected ? 'Sim' : 'Não',
        l.countedBy?.name ?? (l.countedQty !== null ? 'Não contada' : null),
        l.reason,
        l.adjustedQty,
      ]
        .map(csvCell)
        .join(';'),
    );
  }

  return new Response(`﻿${rows.join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="diferencas-${inv.number ?? id}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
