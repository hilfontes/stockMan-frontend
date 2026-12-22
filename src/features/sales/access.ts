import 'server-only';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import type { Session } from '@/types/api';

export function canSell(session: Session): boolean {
  const { role, permissions } = session.user;
  if (role === 'SUPER_ADMIN') return true;
  return ['BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR'].includes(role) && permissions.includes('SELL');
}

/** Só quem tem a permissão "Vender" (ou o Super Admin) entra nas páginas de vendas. */
export async function requireSeller(): Promise<Session> {
  const session = await getSession();
  if (!canSell(session)) redirect(session.user.role === 'PLATFORM_ADMIN' ? '/plataforma/organizacoes' : '/dashboard');
  return session;
}
