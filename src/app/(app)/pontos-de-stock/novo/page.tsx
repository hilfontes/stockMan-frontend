import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { StockPointForm } from '@/features/admin/components/StockPointForm';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Novo Ponto de Stock' };

export default async function NewStockPointPage() {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN');
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Novo Ponto de Stock" />
      <StockPointForm businessUnits={session.businessUnits} />
    </div>
  );
}
