import { cookies } from 'next/headers';
import { type NextRequest } from 'next/server';
import { env } from '@/env';
import { upstreamHeaders } from '@/lib/api/upstream-headers';
import { auditQueryParams, parseAuditFilters } from '@/features/audit/schemas/audit-filters.schema';
import { SESSION_COOKIE } from '@/lib/auth/cookies';
import { toQueryString } from '@/lib/utils';

/**
 * UC-A05 — Exportar a pesquisa da auditoria (CSV ou PDF gerados pela API, com os filtros
 * aplicados). O browser nunca recebe o token; a API aplica a visibilidade e regista a exportação.
 */
export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return new Response('Sessão expirada', { status: 401 });
  const search = Object.fromEntries(request.nextUrl.searchParams);
  const format = search.format === 'PDF' ? 'PDF' : 'CSV';
  const filters = parseAuditFilters(search);
  const query = toQueryString({ ...auditQueryParams(filters, false), format });

  const headers = await upstreamHeaders({ Authorization: `Bearer ${token}` });

  let upstream: Response;
  try {
    upstream = await fetch(`${env.API_URL}/audit/export${query}`, { headers, cache: 'no-store' });
  } catch {
    return new Response('Não foi possível contactar o servidor StockMan. Tente novamente.', { status: 503 });
  }
  if (!upstream.ok || !upstream.body) {
    const problem = (await upstream.json().catch(() => null)) as { detail?: string } | null;
    return new Response(problem?.detail ?? 'Não foi possível exportar a auditoria', { status: upstream.status });
  }
  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? (format === 'PDF' ? 'application/pdf' : 'text/csv; charset=utf-8'),
      'Content-Disposition': upstream.headers.get('Content-Disposition') ?? `attachment; filename="auditoria.${format.toLowerCase()}"`,
      'Cache-Control': 'no-store',
    },
  });
}
