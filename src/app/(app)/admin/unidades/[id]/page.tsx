import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ROUTES } from '@/constants/routes';
import { BusinessUnitForm } from '@/features/admin/components/BusinessUnitForm';
import { StatusButton } from '@/features/admin/components/StatusButton';
import { getBusinessUnit } from '@/features/admin/queries/get-admin';
import { isApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Unidade de Negócio' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ criado?: string }>;
}

export default async function BusinessUnitPage({ params, searchParams }: Props) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN');
  const { id } = await params;
  const { criado } = await searchParams;
  const unit = await getBusinessUnit(id).catch((error: unknown) => {
    if (isApiError(error) && [400, 403, 404].includes(error.status)) notFound();
    throw error;
  });
  const isSuperAdmin = session.user.role === 'SUPER_ADMIN';

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={ROUTES.businessUnits} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Unidades de Negócio
      </Link>
      <PageHeader
        title={unit.name}
        description={`${unit.code} · ${unit.status === 'ACTIVE' ? 'Ativa' : 'Inativa'}`}
        actions={
          isSuperAdmin && (
            <StatusButton
              resource="business-units"
              id={unit.id}
              active={unit.status === 'ACTIVE'}
              confirmMessage="Desativar a UN desativa também os seus pontos de stock. Continuar?"
            />
          )
        }
      />
      <BusinessUnitForm unit={unit} notice={criado ? 'Unidade de Negócio criada.' : undefined} />
    </div>
  );
}
