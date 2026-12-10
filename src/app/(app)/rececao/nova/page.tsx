import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { ReceiptEditor, type ReceiptEditorLine } from '@/features/receipts/components/ReceiptEditor';
import { getSupplierOptions } from '@/features/receipts/queries/get-receipts';
import { receivingPoints } from '@/features/receipts/stock-points';
import { getUnitsOfMeasure } from '@/features/products/queries/get-products';
import type { Product } from '@/features/products/types';
import { api } from '@/lib/api/client';
import { getActiveContext } from '@/lib/auth/context';
import { requireRole } from '@/lib/auth/session';
import { param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Nova Receção de Fornecedor' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * UC-S11 → UC-T08 A1 — "Registar Encomenda" na Reposição: ?produtos=produto:quantidade,...
 * gera as linhas de uma receção prevista com o custo atual do produto.
 */
async function prefillLines(value: string | undefined, expected: boolean): Promise<ReceiptEditorLine[]> {
  const wanted = (value ?? '')
    .split(',')
    .map((chunk) => chunk.split(':'))
    .flatMap(([id, qty]) => (id && UUID.test(id) ? [{ id, qty: Number(qty) > 0 ? Number(qty) : 0 }] : []))
    .slice(0, 50);
  if (wanted.length === 0) return [];
  const [units, products] = await Promise.all([
    getUnitsOfMeasure(),
    Promise.all(wanted.map((w) => api.get<Product>(`/products/${w.id}`).catch(() => null))),
  ]);
  return wanted.flatMap((w, i) => {
    const p = products[i];
    if (!p || p.status !== 'ACTIVE') return [];
    const qty = w.qty > 0 ? String(w.qty) : '';
    return [
      {
        key: `${p.id}-prefill`,
        product: { id: p.id, sku: p.sku, name: p.name, unitCode: units.find((u) => u.id === p.unitOfMeasureId)?.code ?? '', tracksExpiry: p.tracksExpiry, costPrice: p.costPrice },
        expectedQty: expected ? qty : '',
        quantity: expected ? '' : qty,
        rejectedQty: '',
        unitCost: String(p.costPrice),
        lotNumber: '',
        expiryDate: '',
        notes: '',
      },
    ];
  });
}

/** UC-T08 — Registar Receção de Stock de Fornecedor. */
export default async function NewReceiptPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR');
  const params = await searchParams;
  const [context, suppliers] = await Promise.all([getActiveContext(session), getSupplierOptions()]);
  const points = receivingPoints(session, context.businessUnitId);
  const supplierId = param(params, 'supplierId') ?? param(params, 'fornecedor');
  const ponto = param(params, 'ponto');
  const canExpect = session.user.role !== 'WAREHOUSE_OPERATOR';
  const lines = await prefillLines(param(params, 'produtos'), canExpect);

  return (
    <div>
      <PageHeader title="Nova Receção de Fornecedor" description="Registe a mercadoria recebida. O stock só é atualizado quando a receção for confirmada." />
      <ReceiptEditor
        mode="new"
        currency={session.organization?.currency ?? 'AOA'}
        suppliers={suppliers}
        stockPoints={points}
        canExpect={canExpect}
        initial={{
          stockPointId: points.find((p) => p.id === ponto)?.id ?? context.stockPointId ?? (points.length === 1 ? (points[0]?.id ?? '') : ''),
          supplierId: suppliers.some((s) => s.id === supplierId) ? (supplierId ?? '') : '',
          documentType: '',
          documentNumber: '',
          documentDate: '',
          expectedDate: '',
          receivedDate: new Date().toISOString().slice(0, 10),
          orderNumber: '',
          updateCostPrice: false,
          notes: '',
          expected: canExpect && lines.length > 0,
          lines,
        }}
      />
    </div>
  );
}
