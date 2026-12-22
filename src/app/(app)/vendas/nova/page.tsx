import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { requireSeller } from '@/features/sales/access';
import { SaleEditor } from '@/features/sales/components/SaleEditor';
import { getSalePoints } from '@/features/sales/queries/get-sales';
import { getActiveContext } from '@/lib/auth/context';

export const metadata: Metadata = { title: 'Nova Venda' };

/** UC-S16 — Nova venda. */
export default async function NewSalePage() {
  const session = await requireSeller();
  const [context, points] = await Promise.all([getActiveContext(session), getSalePoints()]);
  const currency = session.organization?.currency ?? 'AOA';

  if (points.length === 0) {
    return (
      <div>
        <PageHeader title="Nova Venda" />
        <Card>
          <EmptyState
            title="Nenhum ponto de venda disponível"
            description='Os seus pontos de stock não estão marcados para vender. Peça ao administrador para ativar a opção "Ponto de venda" no ponto de stock.'
          />
        </Card>
      </div>
    );
  }

  const initial = points.find((p) => p.id === context.stockPointId) ?? (points.length === 1 ? points[0] : undefined);
  return (
    <div>
      <PageHeader title="Nova Venda" description="Adicione os produtos e confirme. O stock sai de imediato e a venda fica numerada." />
      <SaleEditor points={points} initialPointId={initial?.id ?? ''} currency={currency} />
    </div>
  );
}
