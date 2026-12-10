import 'server-only';
import { api } from '@/lib/api/client';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type { EmailStatus, NotificationList, NotificationPreferences, OutboxList } from './types';

const PAGE_SIZES = [10, 25, 50, 100];

function pageOf(params: SearchParamsRecord, defaultSize: number) {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZES.includes(pageSize) ? pageSize : defaultSize,
  };
}

/** Filtro "Todas" / "Não lidas" da página de notificações (?filtro=nao-lidas). */
export function parseNotificationFilters(params: SearchParamsRecord) {
  return { ...pageOf(params, 25), unread: param(params, 'filtro') === 'nao-lidas' };
}

export function getNotifications(filters: { page: number; pageSize: number; unread?: boolean }): Promise<NotificationList> {
  return api.get<NotificationList>(`/notifications${toQueryString({ page: filters.page, pageSize: filters.pageSize, unread: filters.unread || undefined })}`);
}

export function getNotificationPreferences(): Promise<NotificationPreferences> {
  return api.get<NotificationPreferences>('/notifications/preferences');
}

const STATUSES: EmailStatus[] = ['PENDING', 'SENT', 'FAILED', 'LOGGED'];

export function parseOutboxFilters(params: SearchParamsRecord) {
  const status = param(params, 'status');
  return {
    ...pageOf(params, 25),
    status: STATUSES.find((s) => s === status),
    template: param(params, 'template')?.slice(0, 80) || undefined,
    search: param(params, 'search')?.slice(0, 120) || undefined,
  };
}

export function getOutbox(filters: ReturnType<typeof parseOutboxFilters>): Promise<OutboxList> {
  return api.get<OutboxList>(`/platform/emails${toQueryString(filters)}`);
}
