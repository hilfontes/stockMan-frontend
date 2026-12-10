import type { ReportColumn, ReportColumnType, ReportRow } from './types';

/** Formatação pt-PT das células (igual à das exportações). */
const LOCALE = 'pt-PT';

function decimalsOf(type: ReportColumnType | undefined, decimals?: number): number {
  if (decimals !== undefined) return decimals;
  if (type === 'integer') return 0;
  if (type === 'number') return 3;
  return 2;
}

export function isNumericType(type: ReportColumnType | undefined): boolean {
  return type === 'integer' || type === 'number' || type === 'money' || type === 'percent';
}

function asNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function formatValue(value: unknown, type: ReportColumnType | undefined, decimals?: number, currency?: string): string {
  if (value === null || value === undefined || value === '') return '—';
  switch (type) {
    case 'integer':
    case 'number':
    case 'money':
    case 'percent': {
      const n = asNumber(value);
      if (n === null) return String(value);
      const d = decimalsOf(type, decimals);
      const text = new Intl.NumberFormat(LOCALE, {
        minimumFractionDigits: type === 'money' ? Math.min(d, 2) : 0,
        maximumFractionDigits: d,
      }).format(n);
      if (type === 'percent') return `${text}%`;
      if (type === 'money' && currency) return `${text}`;
      return text;
    }
    case 'date': {
      const d = new Date(String(value));
      return Number.isNaN(d.getTime())
        ? String(value)
        : new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
    }
    case 'datetime': {
      const d = new Date(String(value));
      return Number.isNaN(d.getTime()) ? String(value) : new Intl.DateTimeFormat(LOCALE, { dateStyle: 'short', timeStyle: 'short' }).format(d);
    }
    default:
      return String(value);
  }
}

export function formatCell(column: ReportColumn, row: ReportRow, currency?: string): string {
  return formatValue(row[column.key], column.type, column.decimals, currency);
}

/** Número compacto para eixos (1 200 / 12,9 mil / 4,2 M). */
export function formatCompact(n: number): string {
  return new Intl.NumberFormat(LOCALE, { notation: Math.abs(n) >= 10_000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);
}

/** Resolve um modelo de ligação "/remessas/{transferId}" com os valores da linha (null se faltar algum). */
export function resolveLink(template: string | undefined, row: ReportRow): string | null {
  if (!template) return null;
  let missing = false;
  const href = template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = row[key];
    if (value === null || value === undefined || value === '') {
      missing = true;
      return '';
    }
    return encodeURIComponent(String(value)).replace(/%2F/gi, '/');
  });
  if (missing || !href.startsWith('/') || href.startsWith('//')) return null;
  return href;
}

export function headerLabel(column: ReportColumn, currency?: string): string {
  return column.type === 'money' && currency ? `${column.label} (${currency})` : column.label;
}
