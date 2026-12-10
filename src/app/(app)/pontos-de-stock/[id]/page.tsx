import { ArrowLeft, Boxes } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { StatusButton } from '@/features/admin/components/StatusButton';
import { StockPointForm } from '@/features/admin/components/StockPointForm';
import { getStockPoint } from '@/features/admin/queries/get-admin';
import { STOCK_POINT_TYPE_LABELS } from '@/features/admin/types';
import { isApiError } from '@/lib/api/errors';
import { getSession, hasRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Ponto de Stock' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ criado?: string }>;
}

export default async function StockPointPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { criado } = await searchParams;
  const session = await getSession();
  const point = await getStockPoint(id).catch((error: unknown) => {
    if (isApiError(error) && [400, 403, 404].includes(error.status)) notFound();
    throw error;
  });
  const canManage = hasRole(session, 'SUPER_ADMIN', 'BU_ADMIN');

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={ROUTES.stockPoints} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Pontos de Stock
      </Link>
      <PageHeader
        title={point.name}
        description={`${point.code} · ${STOCK_POINT_TYPE_LABELS[point.type]} · ${point.status === 'ACTIVE' ? 'Ativo' : 'Inativo'}`}
        actions={
          <>
            <Link href={`${ROUTES.stock}?stockPointId=${point.id}`} className={buttonVariants({ variant: 'secondary' })}>
              <Boxes aria-hidden /> Ver stock
            </Link>
            {canManage && (
              <StatusButton
                resource="stock-points"
                id={point.id}
                active={point.status === 'ACTIVE'}
                confirmMessage="Só é possível desativar um ponto sem stock e sem remessas em curso. Continuar?"
              />
            )}
          </>
        }
      />
      <StockPointForm
        point={point}
        businessUnits={session.businessUnits}
        readOnly={!canManage}
        notice={criado ? 'Ponto de Stock criado.' : undefined}
      />
    </div>
  );
}
