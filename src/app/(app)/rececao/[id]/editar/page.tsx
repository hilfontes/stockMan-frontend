import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ReceiptEditor } from '@/features/receipts/components/ReceiptEditor';
import { getReceipt, getSupplierOptions } from '@/features/receipts/queries/get-receipts';
import { RECEIPT_ROUTES } from '@/features/receipts/routes';
import { receivingPoints } from '@/features/receipts/stock-points';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';
import { param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Editar Receção' };

const day = (v: string | null) => v?.slice(0, 10) ?? '';

/** UC-T08 — editar receção não confirmada ou registar a chegada de uma receção prevista (A1). */
export default async function EditReceiptPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  const { id } = await params;
  const query = await searchParams;
  const session = await getSession();
  const detail = await getReceipt(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  const r = detail.receipt;
  const receiving = r.status === 'EXPECTED' && (param(query, 'receber') === '1' || !detail.actions.includes('EDIT')) && detail.actions.includes('RECEIVE');
  if (!receiving && !detail.actions.includes('EDIT')) redirect(RECEIPT_ROUTES.detail(id));
  const suppliers = await getSupplierOptions();
  const points = receivingPoints(session);
  if (!points.some((p) => p.id === r.stockPointId)) points.push({ id: r.stockPointId, name: detail.point.name, group: detail.point.businessUnitName });

  return (
    <div>
      <PageHeader
        title={receiving ? 'Registar chegada da encomenda' : `Editar ${r.number ?? 'receção'}`}
        description={receiving ? `Confira as quantidades recebidas de ${detail.supplier.name} e indique o documento do fornecedor.` : detail.supplier.name}
      />
      <ReceiptEditor
        mode={receiving ? 'receive' : 'edit'}
        currency={session.organization?.currency ?? 'AOA'}
        suppliers={suppliers}
        stockPoints={points}
        canExpect={false}
        initial={{
          id,
          stockPointId: r.stockPointId,
          supplierId: r.supplierId,
          documentType: r.documentType ?? '',
          documentNumber: r.documentNumber ?? '',
          documentDate: day(r.documentDate),
          expectedDate: day(r.expectedDate),
          receivedDate: day(r.receivedDate) || (receiving ? new Date().toISOString().slice(0, 10) : ''),
          orderNumber: r.orderNumber ?? '',
          updateCostPrice: r.updateCostPrice,
          notes: r.notes ?? '',
          expected: r.status === 'EXPECTED' && !receiving,
          lines: r.lines.map((l) => ({
            key: l.id,
            product: { id: l.product.id, sku: l.product.sku, name: l.product.name, unitCode: l.product.unitCode, tracksExpiry: l.product.tracksExpiry, costPrice: l.product.costPrice },
            expectedQty: l.expectedQty === null ? '' : String(l.expectedQty),
            quantity: receiving && l.quantity === 0 ? String(l.expectedQty ?? '') : String(l.quantity),
            rejectedQty: l.rejectedQty ? String(l.rejectedQty) : '',
            unitCost: String(l.unitCost),
            lotNumber: l.lotNumber ?? '',
            expiryDate: day(l.expiryDate),
            notes: l.notes ?? '',
          })),
        }}
      />
    </div>
  );
}
