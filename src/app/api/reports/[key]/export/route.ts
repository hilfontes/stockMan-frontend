import { cookies } from 'next/headers';
import { type NextRequest } from 'next/server';
import { env } from '@/env';
import { upstreamHeaders } from '@/lib/api/upstream-headers';
import { SESSION_COOKIE } from '@/lib/auth/cookies';

const FORMATS = ['PDF', 'XLSX', 'CSV'] as const;

/**
 * UC-S12 5 — Descarrega a exportação (PDF/Excel/CSV) gerada pela API com os filtros indicados
 * (parâmetro "filters" em JSON). O token fica no servidor (cookie HttpOnly); o ficheiro é
 * reencaminhado tal como a API o devolve (nome, tipo e cabeçalho do relatório).
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!/^[a-z0-9-]{2,80}$/.test(key)) return new Response('Relatório inválido', { status: 400 });
  const format = request.nextUrl.searchParams.get('format')?.toUpperCase() ?? 'PDF';
  if (!FORMATS.includes(format as (typeof FORMATS)[number])) return new Response('Formato inválido', { status: 400 });

  let filters: unknown = {};
  const raw = request.nextUrl.searchParams.get('filters');
  if (raw) {
    try {
      filters = JSON.parse(raw);
    } catch {
      return new Response('Filtros inválidos', { status: 400 });
    }
  }
  if (typeof filters !== 'object' || filters === null || Array.isArray(filters)) return new Response('Filtros inválidos', { status: 400 });

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return new Response('Sessão expirada', { status: 401 });

  const headers = await upstreamHeaders({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' });

  let response: Response;
  try {
    response = await fetch(`${env.API_URL}/reports/${key}/export?format=${format}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(filters),
      cache: 'no-store',
    });
  } catch {
    return new Response('Não foi possível contactar o servidor StockMan.', { status: 503 });
  }
  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as { detail?: string } | null;
    return new Response(problem?.detail ?? 'Não foi possível exportar o relatório.', {
      status: response.status,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  return new Response(response.body, {
    headers: {
      'Content-Type': response.headers.get('content-type') ?? 'application/octet-stream',
      'Content-Disposition': response.headers.get('content-disposition') ?? `attachment; filename="${key}.${format.toLowerCase()}"`,
      'Cache-Control': 'no-store',
    },
  });
}
