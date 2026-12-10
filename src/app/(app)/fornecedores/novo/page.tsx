import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ROUTES } from '@/constants/routes';
import { SupplierForm } from '@/features/suppliers/components/SupplierForm';
import { canManageSuppliers } from '@/features/suppliers/types';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Novo fornecedor' };

export default async function NewSupplierPage() {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR', 'VIEWER');
  if (!canManageSuppliers(session)) redirect(ROUTES.suppliers);
  return (
    <div className="mx-auto max-w-4xl">
      <Link href={ROUTES.suppliers} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Fornecedores
      </Link>
      <PageHeader title="Novo fornecedor" description="O NIF é único na Organização. O código é gerado automaticamente se ficar vazio." />
      <SupplierForm />
    </div>
  );
}
