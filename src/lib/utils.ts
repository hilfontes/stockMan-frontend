import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const LOCALE = 'pt-PT';

export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits }).format(value);
}

export function formatQuantity(value: number): string {
  return formatNumber(value, 3);
}

/** Valor com 2 casas decimais fixas, como nos documentos fiscais. Ex.: "AOA 162 280,70". */
export function formatAmount(value: number, currency = 'AOA'): string {
  return `${currency} ${new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}`;
}

/** Ex.: "AOA 10 356 788" (cartões de resumo e listas). */
export function formatMoney(value: number, currency = 'AOA', maximumFractionDigits = 0): string {
  return `${currency} ${formatNumber(value, maximumFractionDigits)}`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
}

/** "hoje", "amanhã" ou a data — coluna "A Receber" do dashboard. */
export function formatRelativeDay(value: string | Date | null | undefined): string {
  if (!value) return '';
  const target = new Date(value);
  const today = new Date();
  const diff = Math.round(
    (Date.UTC(target.getFullYear(), target.getMonth(), target.getDate()) -
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
      86_400_000,
  );
  if (diff === 0) return 'hoje';
  if (diff === 1) return 'amanhã';
  if (diff === -1) return 'ontem';
  return formatDate(target);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Constrói uma query string ignorando valores vazios. */
export function toQueryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const result = search.toString();
  return result ? `?${result}` : '';
}

export type SearchParamsRecord = Record<string, string | string[] | undefined>;

/** Primeiro valor de um parâmetro de URL. */
export function param(params: SearchParamsRecord, key: string): string | undefined {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

/** Link para a mesma página mantendo os filtros e aplicando alterações (null remove). */
export function hrefWith(pathname: string, params: SearchParamsRecord, changes: Record<string, string | number | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first) search.set(key, first);
  }
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === '') search.delete(key);
    else search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** Dias inteiros até à data (negativo se já passou). */
export function daysUntil(value: string | Date): number {
  return Math.ceil((new Date(value).getTime() - Date.now()) / 86_400_000);
}
