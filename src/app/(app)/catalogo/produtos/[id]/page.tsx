import { ArrowLeft, Boxes } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { getCategories } from '@/features/categories/queries/get-categories';
import { ProductForm } from '@/features/products/components/ProductForm';
import { ProductStatusButton } from '@/features/products/components/ProductStatusButton';
import { getProduct, getUnitsOfMeasure } from '@/features/products/queries/get-products';
import { isApiError } from '@/lib/api/errors';
import { canManageCatalog, getSession } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Produto' };

interface ProductPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ criado?: string }>;
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { id } = await params;
  const { criado } = await searchParams;
  const session = await getSession();
  const product = await getProduct(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  const [categories, units] = await Promise.all([getCategories(), getUnitsOfMeasure()]);
  const canManage = canManageCatalog(session);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={ROUTES.products.list} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Produtos
      </Link>
      <PageHeader
        title={product.name}
        description={`${product.sku} · ${product.status === 'ACTIVE' ? 'Ativo' : 'Inativo'}`}
        actions={
          <>
            <Link href={`${ROUTES.stock}/${product.id}`} className={buttonVariants({ variant: 'secondary' })}>
              <Boxes aria-hidden /> Ver stock
            </Link>
            {canManage && <ProductStatusButton id={product.id} active={product.status === 'ACTIVE'} />}
          </>
        }
      />
      <ProductForm
        product={product}
        categories={categories}
        units={units}
        readOnly={!canManage}
        notice={criado ? `Produto criado com o SKU ${product.sku}.` : undefined}
      />
    </div>
  );
}
