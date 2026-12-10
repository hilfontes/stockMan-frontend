import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { RequisitionEditor } from '@/features/requisitions/components/RequisitionEditor';
import { lineFromCandidate } from '@/features/requisitions/editor-lines';
import { getRequisitionPoints, getRequisitionProducts } from '@/features/requisitions/queries/get-requisitions';
import { getActiveContext } from '@/lib/auth/context';
import { requireRole } from '@/lib/auth/session';
import { param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Nova Requisição' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "produto:quantidade,..." (atalho "Criar Requisição" da Reposição). */
function parseProdutos(value: string | undefined) {
  return (value ?? '')
    .split(',')
    .map((chunk) => chunk.split(':'))
    .flatMap(([productId, qty]) => (productId && UUID.test(productId) ? [{ productId, qty: Number(qty) > 0 ? Number(qty) : 0 }] : []))
    .slice(0, 200);
}

/** UC-T09 1–4 — Criar Requisição (vazia ou pré-preenchida a partir da Reposição). */
export default async function NewRequisitionPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR');
  const params = await searchParams;
  const [context, points] = await Promise.all([getActiveContext(session), getRequisitionPoints()]);

  if (points.requesting.length === 0) {
    return (
      <div>
        <PageHeader title="Nova Requisição" />
        <Card>
          <EmptyState title="Sem pontos requisitantes disponíveis" description="Não tem acesso a nenhum ponto de stock ativo que possa receber remessas." />
        </Card>
      </div>
    );
  }

  const ponto = param(params, 'ponto');
  const fornecedor = param(params, 'fornecedor');
  const requesting =
    points.requesting.find((p) => p.id === ponto) ??
    points.requesting.find((p) => p.id === context.stockPointId) ??
    (points.requesting.length === 1 ? points.requesting[0] : undefined);
  const supplying = points.supplying.find((p) => p.id === fornecedor && p.id !== requesting?.id);

  const produtos = parseProdutos(param(params, 'produtos'));
  const candidates =
    supplying && produtos.length
      ? await getRequisitionProducts({ supplyingStockPointId: supplying.id, requestingStockPointId: requesting?.id, productIds: produtos.map((p) => p.productId) })
      : [];
  const lines = produtos.flatMap(({ productId, qty }) => {
    const c = candidates.find((x) => x.id === productId);
    return c ? [lineFromCandidate(c, qty > 0 ? String(qty) : '')] : [];
  });

  const notice =
    lines.length > 0
      ? `Quantidades sugeridas para repor o stock${requesting ? ` de ${requesting.name}` : ''}. Confirme o ponto fornecedor e ajuste as quantidades.`
      : produtos.length > 0 && !supplying
        ? 'Escolha o ponto fornecedor e adicione os produtos a pedir.'
        : undefined;

  return (
    <div>
      <PageHeader title="Nova Requisição" description="Peça produtos a outro ponto de stock. Pode guardar como rascunho ou submeter de imediato ao ponto fornecedor." />
      <RequisitionEditor
        requesting={points.requesting}
        supplying={points.supplying}
        notice={notice}
        initial={{
          requestingStockPointId: requesting?.id ?? '',
          supplyingStockPointId: supplying?.id ?? '',
          priority: 'NORMAL',
          neededBy: '',
          justification: '',
          lines,
        }}
      />
    </div>
  );
}
