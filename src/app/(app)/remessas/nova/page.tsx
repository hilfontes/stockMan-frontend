import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/empty-state';
import { Card } from '@/components/ui/card';
import { TransferEditor } from '@/features/transfers/components/TransferEditor';
import { lineFromCandidate } from '@/features/transfers/editor-lines';
import { getTransferPoints } from '@/features/transfers/queries/get-transfers';
import type { ProductCandidate } from '@/features/transfers/types';
import { api } from '@/lib/api/client';
import { getActiveContext } from '@/lib/auth/context';
import { requireRole } from '@/lib/auth/session';
import { param, toQueryString, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Nova Remessa' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "produto:ponto:quantidade,..." (atalho "Repor" do dashboard). */
function parseRepor(value: string | undefined) {
  return (value ?? '')
    .split(',')
    .map((chunk) => chunk.split(':'))
    .flatMap(([productId, stockPointId, qty]) =>
      productId && UUID.test(productId) && stockPointId && UUID.test(stockPointId)
        ? [{ productId, stockPointId, qty: Number(qty) > 0 ? Number(qty) : 0 }]
        : [],
    )
    .slice(0, 200);
}

/** UC-T02 — Criar Remessa (vazia ou pré-preenchida a partir do stock/dashboard). */
export default async function NewTransferPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  const params = await searchParams;
  const [context, points] = await Promise.all([getActiveContext(session), getTransferPoints()]);
  const currency = session.organization?.currency ?? 'AOA';

  if (points.origins.length === 0) {
    return (
      <div>
        <PageHeader title="Nova Remessa" />
        <Card>
          <EmptyState title="Sem pontos de origem disponíveis" description="Não tem acesso a nenhum ponto de stock ativo que possa enviar remessas." />
        </Card>
      </div>
    );
  }

  const repor = parseRepor(param(params, 'repor'));
  const produtos = (param(params, 'produtos') ?? '').split(',').filter((id) => UUID.test(id)).slice(0, 200);
  const destinationIds = [...new Set(repor.map((r) => r.stockPointId))];
  const destination = destinationIds.length === 1 ? points.destinations.find((d) => d.id === destinationIds[0]) : undefined;

  // Origem: a indicada em ?origem= (Reposição, Validades); senão o ponto do contexto;
  // senão um armazém central da mesma UN do destino.
  const requestedOrigin = param(params, 'origem');
  const centralIds = new Set(session.businessUnits.flatMap((u) => u.stockPoints.filter((p) => p.type === 'CENTRAL_WAREHOUSE').map((p) => p.id)));
  const candidatesForOrigin = points.origins.filter((o) => o.id !== destination?.id);
  const origin =
    (requestedOrigin ? candidatesForOrigin.find((o) => o.id === requestedOrigin) : undefined) ??
    candidatesForOrigin.find((o) => o.id === context.stockPointId) ??
    candidatesForOrigin.find((o) => centralIds.has(o.id) && (!destination || o.businessUnitId === destination.businessUnitId)) ??
    candidatesForOrigin.find((o) => centralIds.has(o.id)) ??
    (candidatesForOrigin.length === 1 ? candidatesForOrigin[0] : undefined);

  const productIds = [...new Set([...repor.map((r) => r.productId), ...produtos])];
  const candidates =
    origin && productIds.length
      ? await api.get<ProductCandidate[]>(
          `/transfers/products${toQueryString({ originStockPointId: origin.id, destinationStockPointId: destination?.id, productIds: productIds.join(',') })}`,
        )
      : [];
  const qtyById = new Map(repor.map((r) => [r.productId, r.qty]));
  const lines = productIds.flatMap((id) => {
    const c = candidates.find((x) => x.id === id);
    if (!c) return [];
    const suggested = qtyById.get(id) ?? 0;
    return [lineFromCandidate(c, suggested > 0 ? String(suggested) : '')];
  });

  const notice =
    repor.length > 0
      ? destinationIds.length > 1
        ? 'Os produtos sugeridos pertencem a vários pontos: escolha o destino desta remessa (crie uma remessa por destino).'
        : `Quantidades sugeridas para repor o stock${destination ? ` de ${destination.name}` : ''}. Confirme a origem e ajuste as quantidades.`
      : produtos.length > 0
        ? 'Indique as quantidades a enviar e o ponto de destino.'
        : undefined;

  return (
    <div>
      <PageHeader title="Nova Remessa" description="Escolha a origem, o destino e os produtos a enviar. Pode guardar como rascunho ou submeter de imediato." />
      <TransferEditor
        origins={points.origins}
        destinations={points.destinations}
        currency={currency}
        notice={notice}
        initial={{
          originStockPointId: origin?.id ?? '',
          destinationStockPointId: destination?.id ?? '',
          priority: 'NORMAL',
          expectedShipDate: '',
          expectedArrivalDate: '',
          notes: '',
          lines,
        }}
      />
    </div>
  );
}
