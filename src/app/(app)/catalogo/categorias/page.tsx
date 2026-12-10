import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { CategoryManager } from '@/features/categories/components/CategoryManager';
import { getCategories } from '@/features/categories/queries/get-categories';
import { canManageCatalog, getSession } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Categorias' };

/** UC-S04 — Categorias (com imagem) do catálogo da Organização. */
export default async function CategoriesPage() {
  const [session, categories] = await Promise.all([getSession(), getCategories()]);
  return (
    <div>
      <PageHeader
        title="Categorias"
        description={`Catálogo de ${session.organization?.name ?? 'Organização'} · até 2 níveis (categoria › subcategoria)`}
      />
      <CategoryManager categories={categories} canManage={canManageCatalog(session)} />
    </div>
  );
}
