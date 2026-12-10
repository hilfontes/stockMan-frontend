import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ReceiveForm } from '@/features/transfers/components/ReceiveForm';
import { getTransfer } from '@/features/transfers/queries/get-transfers';
import { TRANSFER_ROUTES } from '@/features/transfers/routes';
import { isApiError } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/utils';

export const metadata: Metadata = { title: 'Receber Remessa' };

/** UC-T05 — Receber Remessa (conferência). */
export default async function ReceiveTransferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const transfer = await getTransfer(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  if (!transfer.actions.includes('RECEIVE')) redirect(TRANSFER_ROUTES.detail(id));
  return (
    <div>
      <PageHeader
        title={`Receber ${transfer.header.number ?? ''}`}
        description={`De ${transfer.origin.name} (${transfer.origin.businessUnitName}) · expedida em ${formatDateTime(transfer.header.shippedAt)}`}
      />
      <ReceiveForm transfer={transfer} />
    </div>
  );
}
