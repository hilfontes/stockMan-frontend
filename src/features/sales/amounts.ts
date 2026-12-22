/** Mesmo cálculo da API (sale-policy.lineAmounts): mostra os valores antes de gravar. */
const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export interface LineAmounts {
  discount: number;
  netAmount: number;
  taxAmount: number;
  total: number;
}

export function lineAmounts(line: { quantity: number; unitPrice: number; discountPct: number; taxRate: number }, pricesIncludeTax: boolean): LineAmounts {
  const gross = r2(line.quantity * line.unitPrice);
  const discount = r2((gross * line.discountPct) / 100);
  const value = r2(gross - discount);
  if (pricesIncludeTax) {
    const netAmount = r2(value / (1 + line.taxRate / 100));
    return { discount, netAmount, taxAmount: r2(value - netAmount), total: value };
  }
  const taxAmount = r2((value * line.taxRate) / 100);
  return { discount, netAmount: value, taxAmount, total: r2(value + taxAmount) };
}

export function totalsOf(lines: LineAmounts[]): LineAmounts {
  return {
    discount: r2(lines.reduce((s, l) => s + l.discount, 0)),
    netAmount: r2(lines.reduce((s, l) => s + l.netAmount, 0)),
    taxAmount: r2(lines.reduce((s, l) => s + l.taxAmount, 0)),
    total: r2(lines.reduce((s, l) => s + l.total, 0)),
  };
}
