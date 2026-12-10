import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { TransferEditor } from '@/features/transfers/components/TransferEditor';
import { lineFromDetail } from '@/features/transfers/editor-lines';
import { getTransfer, getTransferPoints } from '@/features/transfers/queries/get-transfers';
import { TRANSFER_ROUTES } from '@/features/transfers/routes';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Editar Remessa' };

/** UC-T02 A1 — editar rascunho. */
export default async function EditTransferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  const transfer = await getTransfer(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  if (!transfer.actions.includes('EDIT')) redirect(TRANSFER_ROUTES.detail(id));
  const points = await getTransferPoints();
  const h = transfer.header;

  return (
    <div>
      <PageHeader title="Editar Remessa" description="Rascunho — as alterações só ficam visíveis para aprovação depois de submeter." />
      <TransferEditor
        origins={points.origins}
        destinations={points.destinations}
        currency={session.organization?.currency ?? 'AOA'}
        initial={{
          id,
          originStockPointId: h.originStockPointId,
          destinationStockPointId: h.destinationStockPointId,
          priority: h.priority,
          expectedShipDate: h.expectedShipDate?.slice(0, 10) ?? '',
          expectedArrivalDate: h.expectedArrivalDate?.slice(0, 10) ?? '',
          notes: h.notes ?? '',
          lines: transfer.lines.map(lineFromDetail),
        }}
      />
    </div>
  );
}
