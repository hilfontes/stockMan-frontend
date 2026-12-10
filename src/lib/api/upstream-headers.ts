import 'server-only';
import { headers as incomingHeaders } from 'next/headers';
import { env } from '@/env';

/** Cabeçalho com o segredo partilhado que prova à API que o pedido vem deste servidor Next.js. */
export const PROXY_KEY_HEADER = 'X-StockMan-Proxy-Key';

/**
 * Cabeçalhos para qualquer pedido do servidor Next.js à API.
 *
 * A API vê o servidor Next.js como cliente, por isso este reenvia o IP e o User-Agent do browser,
 * que vão para a auditoria e para o registo de sessões (UC-A03/A05). Em produção junta o segredo
 * API_PROXY_SECRET: sem ele, a API ignora o X-Forwarded-For, o que impede alguém de falsificar o
 * IP chamando a API diretamente.
 */
export async function upstreamHeaders(init?: HeadersInit): Promise<Headers> {
  const target = new Headers(init);
  try {
    const incoming = await incomingHeaders();
    const forwardedFor = incoming.get('x-forwarded-for') ?? incoming.get('x-real-ip');
    const clientIp = forwardedFor?.split(',')[0]?.trim();
    if (clientIp) target.set('X-Forwarded-For', clientIp);
    const userAgent = incoming.get('user-agent');
    if (userAgent) target.set('User-Agent', userAgent);
  } catch {
    // Fora de um pedido (ex.: build): sem cabeçalhos do cliente.
  }
  if (env.API_PROXY_SECRET) target.set(PROXY_KEY_HEADER, env.API_PROXY_SECRET);
  return target;
}
