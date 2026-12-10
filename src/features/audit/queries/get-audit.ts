import 'server-only';
import { api } from '@/lib/api/client';
import { toQueryString } from '@/lib/utils';
import type { Paginated } from '@/types/api';
import { auditQueryParams, type AuditFilters } from '../schemas/audit-filters.schema';
import type { AuditCatalog, AuditEventDetail, AuditListResult, AuditStats, SuperAdminRow } from '../types';

export function getAuditEvents(filters: AuditFilters): Promise<AuditListResult> {
  return api.get<AuditListResult>(`/audit${toQueryString(auditQueryParams(filters))}`);
}

export function getAuditEvent(id: string): Promise<AuditEventDetail> {
  return api.get<AuditEventDetail>(`/audit/${id}`);
}

export function getAuditStats(scope: { businessUnitId?: string; organizationId?: string }): Promise<AuditStats> {
  return api.get<AuditStats>(`/audit/stats${toQueryString(scope)}`);
}

export function getAuditCatalog(): Promise<AuditCatalog> {
  return api.get<AuditCatalog>('/audit/catalog');
}

export function getSuperAdmins(query: Record<string, string | number | undefined>): Promise<Paginated<SuperAdminRow>> {
  return api.get<Paginated<SuperAdminRow>>(`/platform/super-admins${toQueryString(query)}`);
}
