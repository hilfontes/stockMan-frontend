import { ROUTES } from '@/constants/routes';
import { toQueryString } from '@/lib/utils';
import type { ReplenishmentAlert } from './types';

export type SelectionOutcome = { ok: true; href: string; note?: string } | { ok: false; error: string };

/** Valor mais frequente (desempate pela primeira ocorrência). */
function mostCommon(values: string[]): string | undefined {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: string | undefined;
  for (const [v, n] of counts) if (best === undefined || n > (counts.get(best) ?? 0)) best = v;
  return best;
}

function singlePoint(rows: ReplenishmentAlert[]): { ok: true; pointId: string } | { ok: false; error: string } {
  if (!rows.length) return { ok: false, error: 'Selecione pelo menos uma linha.' };
  const points = new Set(rows.map((r) => r.stockPoint.id));
  if (points.size > 1) {
    return { ok: false, error: 'As linhas selecionadas pertencem a vários pontos: selecione linhas de um único ponto (um documento por destino).' };
  }
  return { ok: true, pointId: rows[0]!.stockPoint.id };
}

const qty = (r: ReplenishmentAlert) => (r.suggestedQty > 0 ? r.suggestedQty : 0);

/** UC-S11 passo 6 — "Criar Remessa" (UC-T02): um destino por remessa, origem sugerida mais frequente. */
export function transferHref(rows: ReplenishmentAlert[]): SelectionOutcome {
  const point = singlePoint(rows);
  if (!point.ok) return point;
  const origins = rows.filter((r) => r.suggestedOrigin.kind === 'POINT' && r.suggestedOrigin.accessible).map((r) => r.suggestedOrigin.id!);
  const origem = mostCommon(origins);
  const repor = rows.map((r) => `${r.product.id}:${point.pointId}:${qty(r)}`).join(',');
  const otherUnits = rows.some((r) => r.suggestedOrigin.kind === 'POINT' && !r.suggestedOrigin.accessible);
  return {
    ok: true,
    href: `${ROUTES.transfers}/nova${toQueryString({ repor, origem })}`,
    note: otherUnits && !origem ? 'A origem sugerida pertence a um ponto a que não tem acesso: considere criar uma requisição.' : undefined,
  };
}

/** UC-S11 passo 6 — "Criar Requisição" (UC-T09) ao ponto fornecedor sugerido. */
export function requisitionHref(rows: ReplenishmentAlert[]): SelectionOutcome {
  const point = singlePoint(rows);
  if (!point.ok) return point;
  const fornecedor = mostCommon(rows.filter((r) => r.suggestedOrigin.kind === 'POINT').map((r) => r.suggestedOrigin.id!));
  const produtos = rows.map((r) => `${r.product.id}:${qty(r)}`).join(',');
  return { ok: true, href: `${ROUTES.requisitions}/nova${toQueryString({ ponto: point.pointId, fornecedor, produtos })}` };
}

/** UC-S11 passo 6 — "Registar Encomenda" (UC-T08 A1 — receção prevista do fornecedor preferencial). */
export function orderHref(rows: ReplenishmentAlert[]): SelectionOutcome {
  const point = singlePoint(rows);
  if (!point.ok) return point;
  const suppliers = rows.flatMap((r) => (r.product.preferredSupplier ? [r.product.preferredSupplier.id] : []));
  const fornecedor = mostCommon(suppliers);
  const produtos = rows.map((r) => `${r.product.id}:${qty(r)}`).join(',');
  return {
    ok: true,
    href: `${ROUTES.receiving}/nova${toQueryString({ ponto: point.pointId, fornecedor, produtos })}`,
    note: new Set(suppliers).size > 1 ? 'Os produtos têm fornecedores preferenciais diferentes: confirme o fornecedor da encomenda.' : undefined,
  };
}
