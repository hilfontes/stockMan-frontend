import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { getCategories } from '@/features/categories/queries/get-categories';
import { InventoryEditor } from '@/features/inventory/components/InventoryEditor';
import { getInventoryProducts } from '@/features/inventory/queries/get-inventories';
import { getActiveContext } from '@/lib/auth/context';
import { requireRole } from '@/lib/auth/session';
import { param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Novo Inventário' };

/** UC-S08 1–3 — Novo inventário (atalhos: ?ponto=<id> e ?produtos=<id,id> → tipo Lista). */
export default async function NewInventoryPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  const params = await searchParams;
  const productIds = (param(params, 'produtos') ?? '').split(',').filter(Boolean);
  const [context, categories, products] = await Promise.all([getActiveContext(session), getCategories('ACTIVE'), getInventoryProducts(productIds)]);
  const points = session.businessUnits
    .filter((u) => !context.businessUnitId || u.id === context.businessUnitId)
    .flatMap((u) => u.stockPoints.map((p) => ({ id: p.id, name: `${p.code} — ${p.name}`, group: `${u.name} (${u.code})` })));
  const requested = param(params, 'ponto');
  const stockPointId = points.some((p) => p.id === requested) ? requested! : (context.stockPointId ?? (points.length === 1 ? (points[0]?.id ?? '') : ''));
  const type = products.length ? 'LIST' : 'TOTAL';

  return (
    <div>
      <PageHeader title="Novo Inventário" description="Defina o ponto, o âmbito e as opções. As linhas a contar são geradas ao criar o inventário (em rascunho)." />
      <InventoryEditor
        mode="new"
        points={points}
        categories={categories.map((c) => ({ id: c.id, name: c.name, parentId: c.parentId }))}
        initial={{
          stockPointId,
          type,
          plannedDate: new Date().toISOString().slice(0, 10),
          description: '',
          blindCount: true,
          blockMovements: type === 'TOTAL',
          categoryIds: [],
          products,
          cyclicCount: '20',
          counterIds: [],
        }}
      />
    </div>
  );
}
