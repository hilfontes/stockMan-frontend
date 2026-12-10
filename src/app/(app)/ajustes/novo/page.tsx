import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { AdjustmentEditor } from '@/features/adjustments/components/AdjustmentEditor';
import { type EditorLine, lineFromCandidate, suggestedLot } from '@/features/adjustments/editor-lines';
import { REASONS } from '@/features/adjustments/labels';
import { getAdjustmentCandidates, getAdjustmentPoints } from '@/features/adjustments/queries/get-adjustments';
import type { AdjustmentDirection, AdjustmentReason } from '@/features/adjustments/types';
import { getActiveContext } from '@/lib/auth/context';
import { requireRole } from '@/lib/auth/session';
import { param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Novo Ajuste' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const uuidList = (value: string | undefined) => [...new Set((value ?? '').split(',').filter((id) => UUID.test(id)))].slice(0, 200);

/**
 * UC-S09 1 — Novo ajuste. Pré-preenchimentos:
 * - ?produto=<id>&ponto=<id> ("Ajustar stock" no detalhe do produto);
 * - ?ponto=<id>&motivo=EXPIRED&direcao=OUT&lotes=<id,id> (A3 — abate de lotes expirados a partir de Validades).
 */
export default async function NewAdjustmentPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  const params = await searchParams;
  const [context, allPoints] = await Promise.all([getActiveContext(session), getAdjustmentPoints()]);
  const points = allPoints.filter((p) => p.active);
  const currency = session.organization?.currency ?? 'AOA';

  if (points.length === 0) {
    return (
      <div>
        <PageHeader title="Novo Ajuste" />
        <Card>
          <EmptyState title="Sem pontos de stock disponíveis" description="Não tem acesso a nenhum ponto de stock ativo." />
        </Card>
      </div>
    );
  }

  const requestedPoint = param(params, 'ponto');
  const point =
    points.find((p) => p.id === requestedPoint) ?? points.find((p) => p.id === context.stockPointId) ?? (points.length === 1 ? points[0] : undefined);
  const reason = REASONS.find((r) => r === param(params, 'motivo')) ?? '';
  const direction: AdjustmentDirection = param(params, 'direcao') === 'IN' ? 'IN' : 'OUT';
  const lotIds = uuidList(param(params, 'lotes'));
  const productIds = uuidList(param(params, 'produto'));

  let lines: EditorLine[] = [];
  let notice: string | undefined;
  if (point && lotIds.length) {
    // A3 — cada lote dá uma linha com a quantidade total do lote.
    const candidates = await getAdjustmentCandidates(point.id, { lotIds });
    lines = lotIds.flatMap((lotId) => {
      for (const c of candidates) {
        const lot = c.lots.find((l) => l.id === lotId);
        if (lot) return [lineFromCandidate(c, { qty: String(lot.quantity), lotNumber: lot.lotNumber })];
      }
      return [];
    });
    const missing = lotIds.length - lines.length;
    notice = `Abate de ${lines.length} lote(s) em ${point.name}: confirme as quantidades e submeta.${
      missing > 0 ? ` ${missing} lote(s) foram ignorados por não terem stock neste ponto.` : ''
    }`;
  } else if (point && productIds.length) {
    const candidates = await getAdjustmentCandidates(point.id, { productIds });
    lines = candidates.map((c) => lineFromCandidate(c, { lotNumber: direction === 'OUT' ? suggestedLot(c.lots, reason as AdjustmentReason | '')?.lotNumber : undefined }));
    notice = 'Indique o tipo, o motivo e a quantidade a ajustar.';
  } else if (requestedPoint && !point) {
    notice = 'O ponto de stock indicado não está disponível: escolha outro.';
  }

  return (
    <div>
      <PageHeader title="Novo Ajuste" description="Registe quebras, perdas, consumo interno ou correções. O stock só é alterado depois da aprovação." />
      <AdjustmentEditor
        points={points}
        currency={currency}
        notice={notice}
        initial={{ stockPointId: point?.id ?? '', direction, reason, reasonDescription: '', notes: '', lines }}
      />
    </div>
  );
}
