import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { AdjustmentEditor } from '@/features/adjustments/components/AdjustmentEditor';
import { type EditorLine, nextLineKey } from '@/features/adjustments/editor-lines';
import { getAdjustment, getAdjustmentCandidates, getAdjustmentPoints } from '@/features/adjustments/queries/get-adjustments';
import { ADJUSTMENT_ROUTES } from '@/features/adjustments/routes';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Editar Ajuste' };

/** UC-S09 — editar rascunho. */
export default async function EditAdjustmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  const detail = await getAdjustment(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  if (!detail.actions.includes('EDIT')) redirect(ADJUSTMENT_ROUTES.detail(id));
  const a = detail.adjustment;
  const [points, candidates] = await Promise.all([
    getAdjustmentPoints(),
    getAdjustmentCandidates(a.stockPointId, { productIds: [...new Set(a.lines.map((l) => l.productId))] }),
  ]);
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const lines: EditorLine[] = a.lines.map((l) => {
    const c = byId.get(l.productId);
    return {
      key: nextLineKey(),
      productId: l.productId,
      sku: l.product.sku,
      name: l.product.name,
      unitCode: l.product.unitCode,
      tracksExpiry: l.product.tracksExpiry,
      costPrice: l.product.costPrice,
      available: c?.available ?? l.stock?.available ?? null,
      reserved: c?.stock.reserved ?? 0,
      lots: c?.lots ?? [],
      qty: String(l.quantity),
      lotNumber: l.lotNumber ?? '',
      expiryDate: l.expiryDate?.slice(0, 10) ?? '',
      notes: l.notes ?? '',
    };
  });

  return (
    <div>
      <PageHeader title="Editar Ajuste" description="Rascunho — o stock só é alterado depois de submetido e aprovado." />
      <AdjustmentEditor
        points={points.filter((p) => p.active)}
        currency={session.organization?.currency ?? 'AOA'}
        initial={{
          id,
          stockPointId: a.stockPointId,
          direction: a.direction,
          reason: a.reason,
          reasonDescription: a.reasonDescription ?? '',
          notes: a.notes ?? '',
          lines,
        }}
      />
    </div>
  );
}
