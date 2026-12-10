import { cookies } from 'next/headers';
import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { env } from '@/env';
import { upstreamHeaders } from '@/lib/api/upstream-headers';
import { SESSION_COOKIE } from '@/lib/auth/cookies';

const paramsSchema = z.object({ id: z.uuid() });
const sizeSchema = z.enum(['sm', 'md', 'original']).catch('md');

/**
 * Proxy das imagens de categoria: o browser nunca recebe o token; a API só devolve
 * imagens da Organização do utilizador (UC-S15 RNF 3).
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) return new Response(null, { status: 404 });
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return new Response(null, { status: 401 });

  const size = sizeSchema.parse(request.nextUrl.searchParams.get('size'));
  const upstream = await fetch(`${env.API_URL}/categories/${parsed.data.id}/image?size=${size}`, {
    headers: await upstreamHeaders({ Authorization: `Bearer ${token}` }),
    cache: 'no-store',
  });
  if (!upstream.ok || !upstream.body) return new Response(null, { status: upstream.status === 401 ? 401 : 404 });

  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'image/webp',
      // URL inclui a versão da imagem (?v=) → pode ficar em cache privada por longo tempo
      'Cache-Control': 'private, max-age=604800, immutable',
    },
  });
}
