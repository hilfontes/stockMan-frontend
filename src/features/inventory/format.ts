import { formatMoney, formatNumber, formatQuantity } from '@/lib/utils';

/** Diferença com sinal (+3 / −2,5). */
export function formatSignedQty(value: number | null): string {
  if (value === null) return '—';
  if (Math.abs(value) < 1e-9) return '0';
  return `${value > 0 ? '+' : '−'}${formatQuantity(Math.abs(value))}`;
}

export function formatSignedMoney(value: number | null, currency: string): string {
  if (value === null) return '—';
  if (Math.abs(value) < 0.005) return formatMoney(0, currency, 2);
  return `${value > 0 ? '+' : '−'}${formatMoney(Math.abs(value), currency, 2)}`;
}

/** Diferença percentual; null = sem quantidade no sistema e stock encontrado. */
export function formatDiffPct(value: number | null, diffQty: number | null): string {
  if (value === null) return diffQty && diffQty > 0 ? 'novo' : '—';
  if (Math.abs(value) < 1e-9) return '0%';
  return `${value > 0 ? '+' : '−'}${formatNumber(Math.abs(value), 1)}%`;
}

/** Converte o texto do campo (aceita vírgula decimal) em quantidade; '' = sem contagem. */
export function parseQty(text: string): number | null | undefined {
  const t = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.round(n * 1000) / 1000;
}

/** Quantidade para o campo de edição (vírgula decimal, sem separador de milhares). */
export function qtyText(value: number | null): string {
  return value === null ? '' : String(value).replace('.', ',');
}
