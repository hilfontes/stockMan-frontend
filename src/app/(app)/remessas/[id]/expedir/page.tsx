import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ShipForm } from '@/features/transfers/components/ShipForm';
import { getTransfer } from '@/features/transfers/queries/get-transfers';
import { TRANSFER_ROUTES } from '@/features/transfers/routes';
import { isApiError } from '@/lib/api/errors';

export const metadata: Metadata = { title: 'Expedir Remessa' };

/** UC-T04 — Expedir Remessa. */
export default async function ShipTransferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const transfer = await getTransfer(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  if (!transfer.actions.includes('SHIP')) redirect(TRANSFER_ROUTES.detail(id));
  return (
    <div>
      <PageHeader
        title={`Expedir ${transfer.header.number ?? ''}`}
        description={`${transfer.origin.name} → ${transfer.destination.name} (${transfer.destination.businessUnitName})`}
      />
      <ShipForm transfer={transfer} />
    </div>
  );
}
