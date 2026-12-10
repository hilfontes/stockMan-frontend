import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { getSupplierOptions } from '@/features/receipts/queries/get-receipts';
import { receivingPoints } from '@/features/receipts/stock-points';
import { SupplierReturnEditor } from '@/features/returns/components/SupplierReturnEditor';
import { lineFromStock, linesFromReceipt, receiptHeader, type ReturnEditorLine } from '@/features/returns/editor-lines';
import { getReceiptReturnSource, getReturnStock, getSupplierReturn } from '@/features/returns/queries/get-returns';
import { RETURN_ROUTES } from '@/features/returns/routes';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Editar Devolução' };

/** UC-T10 — editar uma devolução em rascunho. */
export default async function EditSupplierReturnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  const detail = await getSupplierReturn(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  if (!detail.actions.includes('EDIT')) redirect(RETURN_ROUTES.detail(id));
  const r = detail.ret;
  const [suppliers, stock] = await Promise.all([getSupplierOptions(), getReturnStock(r.stockPointId, r.lines.map((l) => l.productId))]);
  const points = receivingPoints(session);
  if (!points.some((p) => p.id === r.stockPointId)) points.push({ id: r.stockPointId, name: detail.point.name, group: detail.point.businessUnitName });

  let lines: ReturnEditorLine[];
  let receipt = null;
  if (r.receiptId) {
    const source = await getReceiptReturnSource(r.receiptId, r.id);
    receipt = receiptHeader(source);
    lines = linesFromReceipt(source, new Map(r.lines.filter((l) => l.receiptLineId).map((l) => [l.receiptLineId!, { quantity: l.quantity, notes: l.notes }])));
  } else {
    const byProduct = new Map(stock.products.map((p) => [p.product.id, p]));
    lines = r.lines.map((l) => {
      const option = byProduct.get(l.productId);
      const base = { key: l.id, lotNumber: l.lotNumber ?? '', quantity: String(l.quantity), notes: l.notes ?? '' };
      return option
        ? lineFromStock(option, base)
        : { ...base, product: l.product, receiptLineId: null, unitCost: l.unitCost, available: 0, lots: [], received: null, returned: null, returnable: null, expiryDate: l.expiryDate };
    });
  }

  return (
    <div>
      <PageHeader title="Editar devolução" description={`${detail.supplier.name} · ${detail.point.name}`} />
      <SupplierReturnEditor
        currency={session.organization?.currency ?? 'AOA'}
        suppliers={suppliers}
        stockPoints={points}
        initial={{
          id,
          stockPointId: r.stockPointId,
          supplierId: r.supplierId,
          reason: r.reason,
          notes: r.notes ?? '',
          receipt,
          lines,
          approvalLimit: stock.point.approvalLimit,
        }}
      />
    </div>
  );
}
