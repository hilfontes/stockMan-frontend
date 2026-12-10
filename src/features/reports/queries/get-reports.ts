import 'server-only';
import { api } from '@/lib/api/client';
import { toQueryString } from '@/lib/utils';
import type { ReportCatalogEntry, ReportDetail, ReportRecipient, ReportSchedule, ReportView } from '../types';

export function getReportCatalog(): Promise<ReportCatalogEntry[]> {
  return api.get<ReportCatalogEntry[]>('/reports');
}

export function getReport(key: string): Promise<ReportDetail> {
  return api.get<ReportDetail>(`/reports/${encodeURIComponent(key)}`);
}

export function getReportViews(reportKey?: string): Promise<ReportView[]> {
  return api.get<ReportView[]>(`/reports/views${toQueryString({ reportKey })}`);
}

export function getReportSchedules(): Promise<ReportSchedule[]> {
  return api.get<ReportSchedule[]>('/reports/schedules');
}

export function getReportRecipients(): Promise<ReportRecipient[]> {
  return api.get<ReportRecipient[]>('/reports/recipients');
}
