import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { apiRequest } from '@/lib/api/client';
import type { Permission, Role, Session } from '@/types/api';

/** Sessão do utilizador (deduplicada por pedido). Sem sessão válida → /login. */
export const getSession = cache(async (): Promise<Session> => apiRequest<Session>('/auth/me'));

export function hasRole(session: Session, ...roles: Role[]): boolean {
  return roles.includes(session.user.role);
}

export function canManageCatalog(session: Session): boolean {
  return session.user.role === 'SUPER_ADMIN' || session.user.permissions.includes('MANAGE_CATALOG');
}

export function canManageStock(session: Session): boolean {
  return hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
}

export function hasPermission(session: Session, permission: Permission): boolean {
  return session.user.permissions.includes(permission);
}

/** Restringe a página a determinados perfis (o resto do controlo é feito pela API). */
export async function requireRole(...roles: Role[]): Promise<Session> {
  const session = await getSession();
  if (!roles.includes(session.user.role)) redirect(session.user.role === 'PLATFORM_ADMIN' ? '/plataforma/organizacoes' : '/dashboard');
  return session;
}
