/** UC-S12 — Relatórios: tipos partilhados com a API (/reports). */
export type ReportTheme = 'STOCK' | 'MOVEMENTS' | 'TRANSFERS' | 'RECEIPTS' | 'INVENTORY' | 'MANAGEMENT';
export type ReportColumnType = 'text' | 'integer' | 'number' | 'money' | 'percent' | 'date' | 'datetime';
export type ReportFormat = 'PDF' | 'XLSX' | 'CSV';
export type ReportFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export const THEME_ORDER: ReportTheme[] = ['STOCK', 'MOVEMENTS', 'TRANSFERS', 'RECEIPTS', 'INVENTORY', 'MANAGEMENT'];

export interface ReportParam {
  key: string;
  label: string;
  type: 'integer' | 'number' | 'boolean' | 'select';
  default: number | boolean | string;
  min?: number;
  max?: number;
  options?: Array<{ value: string; label: string }>;
  help?: string;
}

export interface ReportFilterSpec {
  period?: 'required' | 'optional';
  defaultPeriodDays?: number;
  date?: 'required' | 'optional';
  categories?: boolean;
  products?: boolean;
  singleProduct?: boolean;
  singleStockPoint?: boolean;
  suppliers?: boolean;
  groupBy?: { options: string[]; default: string };
  params?: ReportParam[];
}

export interface ReportCatalogEntry {
  key: string;
  theme: ReportTheme;
  themeLabel: string;
  title: string;
  description: string;
  filters: ReportFilterSpec;
  groupByLabels: Record<string, string>;
  favorite: boolean;
}

export interface ReportDetail extends ReportCatalogEntry {
  /** Hoje no fuso da aplicação (AAAA-MM-DD) */
  today: string;
}

/** Filtros enviados à API (mesma forma que ReportFilters no backend) */
export interface ReportFilters {
  businessUnitIds?: string[];
  stockPointIds?: string[];
  from?: string;
  to?: string;
  date?: string;
  periodDays?: number;
  categoryIds?: string[];
  productIds?: string[];
  supplierIds?: string[];
  groupBy?: string;
  params?: Record<string, number | boolean | string>;
}

export interface ReportColumn {
  key: string;
  label: string;
  type?: ReportColumnType;
  decimals?: number;
  total?: 'sum' | 'avg' | 'count';
  width?: number;
  link?: string;
}

export interface ReportChart {
  type: 'bar' | 'stacked-bar' | 'line' | 'pie';
  x: string;
  series: Array<{ key: string; label: string }>;
  limit?: number;
}

export interface ReportMatrix {
  rowKey: string;
  rowLabel: string;
  rowIdKey?: string;
  columnKey: string;
  columnIdKey?: string;
  valueKey: string;
  valueType?: ReportColumnType;
}

export interface ReportRowTone {
  key: string;
  when: unknown;
  tone: 'warning' | 'danger' | 'success';
}

export type ReportRow = Record<string, unknown>;

export interface ReportResult {
  columns: ReportColumn[];
  rows: ReportRow[];
  totals?: Record<string, unknown>;
  chart?: ReportChart;
  matrix?: ReportMatrix;
  kpis?: Array<{ label: string; value: number | string; type?: ReportColumnType }>;
  notes?: string[];
  rowTone?: ReportRowTone | ReportRowTone[];
}

export interface ReportRunResponse {
  report: ReportCatalogEntry;
  filters: ReportFilters;
  result: ReportResult;
  truncated: boolean;
  rowCount: number;
  rowLimit: number;
  meta: {
    generatedAt: string;
    generatedBy: string;
    organizationName: string;
    businessUnits: string;
    lines: Array<{ label: string; value: string }>;
    currency: string;
    timeZone: string;
  };
}

export interface ReportView {
  id: string;
  reportKey: string;
  reportTitle: string;
  name: string;
  filters: ReportFilters;
  shared: boolean;
  own: boolean;
  ownerName: string;
  updatedAt: string;
}

export interface ReportSchedule {
  id: string;
  reportKey: string;
  reportTitle: string;
  name: string;
  filters: ReportFilters;
  format: ReportFormat;
  frequency: ReportFrequency;
  dayOfWeek: number | null;
  dayOfMonth: number | null;
  hour: number;
  recipientIds: string[];
  recipients: Array<{ id: string; name: string }>;
  active: boolean;
  nextRunAt: string | null;
  lastRunAt: string | null;
  lastStatus: string | null;
  lastError: string | null;
  own: boolean;
  ownerName: string;
  timeZone: string;
}

export interface ReportRecipient {
  id: string;
  name: string;
  email: string;
  role: string;
  businessUnitName: string | null;
}

export const FORMAT_LABELS: Record<ReportFormat, string> = { PDF: 'PDF', XLSX: 'Excel', CSV: 'CSV' };
export const FREQUENCY_LABELS: Record<ReportFrequency, string> = { DAILY: 'Diário', WEEKLY: 'Semanal', MONTHLY: 'Mensal' };
export const WEEKDAY_LABELS = ['', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
