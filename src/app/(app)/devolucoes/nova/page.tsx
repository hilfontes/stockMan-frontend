import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/alert';
import { getSupplierOptions } from '@/features/receipts/queries/get-receipts';
import { receivingPoints } from '@/features/receipts/stock-points';
import { SupplierReturnEditor } from '@/features/returns/components/SupplierReturnEditor';
import { lineFromStock, linesFromReceipt, receiptHeader, type ReturnEditorInitial } from '@/features/returns/editor-lines';
import { getReceiptReturnSource, getReturnStock, isUuid } from '@/features/returns/queries/get-returns';
import { isApiError } from '@/lib/api/errors';
import { getActiveContext } from '@/lib/auth/context';
import { requireRole } from '@/lib/auth/session';
import { param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Nova Devolução a Fornecedor' };

/**
 * UC-T10 1 — Nova devolução a fornecedor. Atalhos: ?rececao=<id> (a partir de uma receção) e
 * ?ponto=<id>&produtos=<id,…> (ex.: lotes expirados nas Validades).
 */
export default async function NewSupplierReturnPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  const params = await searchParams;
  const [context, suppliers] = await Promise.all([getActiveContext(session), getSupplierOptions()]);
  const points = receivingPoints(session, context.businessUnitId);
  const receiptId = param(params, 'rececao');
  const pointParam = param(params, 'ponto');
  const productIds = (param(params, 'produtos') ?? '').split(',').filter(isUuid).slice(0, 200);
  const supplierParam = param(params, 'fornecedor');

  let error: string | null = null;
  const initial: ReturnEditorInitial = {
    stockPointId: context.stockPointId ?? (points.length === 1 ? (points[0]?.id ?? '') : ''),
    supplierId: isUuid(supplierParam) && suppliers.some((s) => s.id === supplierParam) ? supplierParam : '',
    reason: '',
    notes: '',
    receipt: null,
    lines: [],
    approvalLimit: null,
  };

  try {
    if (isUuid(receiptId)) {
      const source = await getReceiptReturnSource(receiptId);
      const stock = await getReturnStock(source.receipt.stockPointId, []);
      initial.stockPointId = source.receipt.stockPointId;
      initial.supplierId = source.receipt.supplierId;
      initial.receipt = receiptHeader(source);
      initial.lines = linesFromReceipt(source);
      initial.approvalLimit = stock.point.approvalLimit;
      if (!points.some((p) => p.id === source.receipt.stockPointId)) {
        points.push({ id: stock.point.id, name: stock.point.name, group: stock.point.businessUnitName });
      }
    } else {
      const stockPointId = isUuid(pointParam) ? pointParam : initial.stockPointId;
      if (stockPointId) {
        const stock = await getReturnStock(stockPointId, productIds);
        initial.stockPointId = stockPointId;
        initial.approvalLimit = stock.point.approvalLimit;
        initial.lines = stock.products.map((p) => lineFromStock(p));
        if (!points.some((p) => p.id === stockPointId)) points.push({ id: stock.point.id, name: stock.point.name, group: stock.point.businessUnitName });
      }
    }
  } catch (e) {
    if (!isApiError(e)) throw e;
    error = e.message;
  }

  return (
    <div>
      <PageHeader
        title="Nova Devolução a Fornecedor"
        description="Produtos defeituosos, fora de validade ou em excesso. O stock só sai quando o operador confirmar a saída."
      />
      {error && (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      )}
      <SupplierReturnEditor currency={session.organization?.currency ?? 'AOA'} suppliers={suppliers} stockPoints={points} initial={initial} />
    </div>
  );
}
