import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ROUTES } from '@/constants/routes';
import { SupplierForm } from '@/features/suppliers/components/SupplierForm';
import { SupplierStatusButton } from '@/features/suppliers/components/SupplierStatusButton';
import { getSupplier } from '@/features/suppliers/queries/get-suppliers';
import { canManageSuppliers } from '@/features/suppliers/types';
import { isApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Fornecedor' };

interface SupplierPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ criado?: string }>;
}

/** UC-S14 A1/A2 — Ficha do fornecedor (só leitura para quem não gere fornecedores). */
export default async function SupplierPage({ params, searchParams }: SupplierPageProps) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR', 'VIEWER');
  const { id } = await params;
  const { criado } = await searchParams;
  const supplier = await getSupplier(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  const canManage = canManageSuppliers(session);
  const active = supplier.status === 'ACTIVE';

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={ROUTES.suppliers} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Fornecedores
      </Link>
      <PageHeader
        title={supplier.name}
        description={`${supplier.code} · NIF ${supplier.nif} · ${active ? 'Ativo' : 'Inativo'}`}
        actions={canManage && <SupplierStatusButton id={supplier.id} active={active} />}
      />
      <SupplierForm
        supplier={supplier}
        readOnly={!canManage}
        notice={criado ? `Fornecedor criado com o código ${supplier.code}.` : undefined}
      />
    </div>
  );
}
