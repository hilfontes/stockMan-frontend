import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { RequisitionEditor } from '@/features/requisitions/components/RequisitionEditor';
import { lineFromDetail } from '@/features/requisitions/editor-lines';
import { getRequisition, getRequisitionPoints } from '@/features/requisitions/queries/get-requisitions';
import { REQUISITION_ROUTES } from '@/features/requisitions/routes';
import { isApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Editar Requisição' };

/** UC-T09 — editar rascunho de requisição. */
export default async function EditRequisitionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR');
  const { id } = await params;
  const [requisition, points] = await Promise.all([
    getRequisition(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
    getRequisitionPoints(),
  ]);
  if (!requisition.actions.includes('EDIT')) redirect(REQUISITION_ROUTES.detail(id));
  const h = requisition.header;
  // O ponto requisitante atual tem de constar das opções mesmo que tenha perdido acesso.
  const requesting = points.requesting.some((p) => p.id === h.requestingStockPointId)
    ? points.requesting
    : [...points.requesting, { ...requisition.requesting, accessible: true, stockVisible: true }];

  return (
    <div>
      <PageHeader title="Editar Requisição" description="Rascunho — ajuste os pontos, os produtos e as quantidades antes de submeter." />
      <RequisitionEditor
        requesting={requesting}
        supplying={points.supplying}
        initial={{
          id: h.id,
          requestingStockPointId: h.requestingStockPointId,
          supplyingStockPointId: h.supplyingStockPointId,
          priority: h.priority,
          neededBy: h.neededBy ? h.neededBy.slice(0, 10) : '',
          justification: h.justification ?? '',
          lines: requisition.lines.map(lineFromDetail),
        }}
      />
    </div>
  );
}
