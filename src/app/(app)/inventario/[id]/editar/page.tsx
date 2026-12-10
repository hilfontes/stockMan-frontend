import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { getCategories } from '@/features/categories/queries/get-categories';
import { InventoryEditor } from '@/features/inventory/components/InventoryEditor';
import { getInventory } from '@/features/inventory/queries/get-inventories';
import { INVENTORY_ROUTES } from '@/features/inventory/routes';
import type { InventoryProductOption } from '@/features/inventory/types';
import { isApiError } from '@/lib/api/errors';
import { getActiveContext } from '@/lib/auth/context';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Editar Inventário' };

/** UC-S08 — editar rascunho (as linhas são regeneradas ao guardar). */
export default async function EditInventoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  const [detail, context, categories] = await Promise.all([
    getInventory(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
    getActiveContext(session),
    getCategories('ACTIVE'),
  ]);
  if (!detail.actions.includes('EDIT')) redirect(INVENTORY_ROUTES.detail(id));
  const inv = detail.inventory;
  const points = session.businessUnits
    .filter((u) => !context.businessUnitId || u.id === context.businessUnitId || u.stockPoints.some((p) => p.id === inv.stockPointId))
    .flatMap((u) => u.stockPoints.map((p) => ({ id: p.id, name: `${p.code} — ${p.name}`, group: `${u.name} (${u.code})` })));
  const products = new Map<string, InventoryProductOption>();
  if (inv.type === 'LIST') {
    for (const l of detail.lines) {
      const { id: pid, sku, name, unitCode, tracksExpiry } = l.product;
      products.set(pid, { id: pid, sku, name, unitCode, tracksExpiry });
    }
  }

  return (
    <div>
      <PageHeader title={`Editar ${inv.number ?? 'inventário'}`} description="Ao guardar, a lista de linhas a contar é gerada de novo com o stock atual." />
      <InventoryEditor
        mode="edit"
        points={points}
        categories={categories.map((c) => ({ id: c.id, name: c.name, parentId: c.parentId }))}
        initial={{
          id,
          stockPointId: inv.stockPointId,
          type: inv.type,
          plannedDate: inv.plannedDate?.slice(0, 10) ?? '',
          description: inv.description ?? '',
          blindCount: inv.blindCount,
          blockMovements: inv.blockMovements,
          categoryIds: inv.categoryIds,
          products: [...products.values()],
          cyclicCount: inv.cyclicCount ? String(inv.cyclicCount) : '20',
          counterIds: inv.counterIds,
        }}
      />
    </div>
  );
}
