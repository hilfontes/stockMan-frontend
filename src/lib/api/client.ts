import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { env } from '@/env';
import { SESSION_COOKIE } from '@/lib/auth/cookies';
import { ApiError, type ProblemDetail } from './errors';
import { upstreamHeaders } from './upstream-headers';

interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  /** Corpo JSON (objeto) ou FormData (multipart). */
  body?: unknown;
  /** false para pedidos públicos (login, ativação). */
  authenticated?: boolean;
}

function isProblem(value: unknown): value is ProblemDetail {
  return typeof value === 'object' && value !== null && 'status' in value;
}

/**
 * Chamada à API a partir do servidor Next.js. O token vem do cookie HttpOnly; a resposta
 * é desembrulhada do envelope { data, timestamp }. Sessão expirada → /sessao-expirada.
 */
export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, authenticated = true, headers, ...init } = options;
  const requestHeaders = await upstreamHeaders(headers);
  requestHeaders.set('Accept', 'application/json');

  if (authenticated) {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) redirect('/login');
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`${env.API_URL}${path}`, { ...init, headers: requestHeaders, body: payload, cache: 'no-store' });
  } catch {
    throw new ApiError({ status: 503, detail: 'Não foi possível contactar o servidor StockMan. Tente novamente.' });
  }

  if (response.status === 401 && authenticated) {
    // UC-A03 — motivo do fim da sessão (inatividade, outro dispositivo, Admin…) para a mensagem no login.
    const problem: unknown = await response.json().catch(() => null);
    const reason = isProblem(problem) && problem.code === 'SESSION_ENDED' ? (problem.details as { reason?: string } | undefined)?.reason : undefined;
    redirect(reason ? `/sessao-expirada?motivo=${encodeURIComponent(reason)}` : '/sessao-expirada');
  }
  if (response.status === 204) return undefined as T;

  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(isProblem(json) ? json : { status: response.status, detail: response.statusText });
  }
  return (json as { data: T }).data;
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PUT', body }),
};
