import { cookies } from 'next/headers';
import { type NextRequest } from 'next/server';
import { env } from '@/env';
import { upstreamHeaders } from '@/lib/api/upstream-headers';
import { SESSION_COOKIE } from '@/lib/auth/cookies';

/** UC-S05 A3 — Descarregar o modelo de importação (vazio ou com os produtos atuais). */
export async function GET(request: NextRequest) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return new Response('Sessão expirada', { status: 401 });
  const withProducts = request.nextUrl.searchParams.get('comProdutos') === '1';

  const headers = await upstreamHeaders({ Authorization: `Bearer ${token}` });

  let upstream: Response;
  try {
    upstream = await fetch(`${env.API_URL}/products/import/template${withProducts ? '?withProducts=true' : ''}`, { headers, cache: 'no-store' });
  } catch {
    return new Response('Não foi possível contactar o servidor StockMan. Tente novamente.', { status: 503 });
  }
  if (!upstream.ok || !upstream.body) {
    const problem = (await upstream.json().catch(() => null)) as { detail?: string } | null;
    return new Response(problem?.detail ?? 'Não foi possível gerar o modelo', { status: upstream.status });
  }
  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': upstream.headers.get('Content-Disposition') ?? 'attachment; filename="modelo-importacao-produtos.xlsx"',
      'Cache-Control': 'no-store',
    },
  });
}
