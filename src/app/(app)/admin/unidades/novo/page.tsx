import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { BusinessUnitForm } from '@/features/admin/components/BusinessUnitForm';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Nova Unidade de Negócio' };

export default async function NewBusinessUnitPage() {
  await requireRole('SUPER_ADMIN');
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Nova Unidade de Negócio" description="Depois de criada, adicione os pontos de stock e os utilizadores." />
      <BusinessUnitForm />
    </div>
  );
}
