import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ROUTES } from '@/constants/routes';
import { getCategories } from '@/features/categories/queries/get-categories';
import { ProductForm } from '@/features/products/components/ProductForm';
import { getUnitsOfMeasure } from '@/features/products/queries/get-products';
import { canManageCatalog, getSession } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Novo produto' };

export default async function NewProductPage() {
  const session = await getSession();
  if (!canManageCatalog(session)) redirect(ROUTES.products.list);
  const [categories, units] = await Promise.all([getCategories(), getUnitsOfMeasure()]);
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Novo produto" description="Os produtos não têm imagem; a navegação visual é feita pelas categorias." />
      <ProductForm categories={categories} units={units} />
    </div>
  );
}
