import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { TransferReturnForm } from '@/features/returns/components/TransferReturnForm';
import { TRANSFER_RETURN_REASON_LABEL } from '@/features/returns/labels';
import { getTransferReturnSource } from '@/features/returns/queries/get-returns';
import { STATUS_LABEL } from '@/features/transfers/labels';
import { TRANSFER_ROUTES } from '@/features/transfers/routes';
import type { TransferStatus } from '@/features/transfers/types';
import { isApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/session';
import { formatDateTime } from '@/lib/utils';

export const metadata: Metadata = { title: 'Devolver à Origem' };

/** UC-T10 Retorno ao Ponto de Origem — a partir de uma remessa recebida. */
export default async function TransferReturnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER');
  let source;
  try {
    source = await getTransferReturnSource(id);
  } catch (error) {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    if (!isApiError(error)) throw error;
    return (
      <div className="space-y-5">
        <Link href={TRANSFER_ROUTES.detail(id)} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Voltar à remessa
        </Link>
        <PageHeader title="Devolver à Origem" />
        <Alert tone="error">{error.message}</Alert>
      </div>
    );
  }
  const t = source.transfer;
  const nothing = source.lines.every((l) => l.returnableQty <= 0);

  return (
    <div className="space-y-5">
      <div>
        <Link href={TRANSFER_ROUTES.detail(t.id)} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Remessa {t.number}
        </Link>
        <PageHeader
          title="Devolver à Origem"
          description={`Cria uma remessa do tipo Retorno com referência à remessa ${t.number ?? ''}, limitada às quantidades recebidas.`}
        />
      </div>

      <Card>
        <CardContent className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1 rounded-lg border border-border p-4">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">Devolve (origem do retorno)</p>
            <p className="mt-1 font-semibold">{t.returning.name}</p>
            <p className="text-sm text-muted">
              {t.returning.code} · {t.returning.businessUnitName}
            </p>
          </div>
          <ArrowRight className="mx-auto size-5 shrink-0 rotate-90 text-muted sm:rotate-0" aria-hidden />
          <div className="min-w-0 flex-1 rounded-lg border border-border p-4">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">Recebe (origem da remessa {t.number})</p>
            <p className="mt-1 font-semibold">{t.receiving.name}</p>
            <p className="text-sm text-muted">
              {t.receiving.code} · {t.receiving.businessUnitName}
            </p>
          </div>
          <div className="text-sm text-muted sm:w-48">
            {STATUS_LABEL[t.status as TransferStatus] ?? t.status}
            <br />
            Recebida {formatDateTime(t.receivedAt)}
          </div>
        </CardContent>
      </Card>

      {source.previousReturns.length > 0 && (
        <Alert tone="info">
          Retornos anteriores desta remessa:{' '}
          {source.previousReturns.map((p, i) => (
            <span key={p.id}>
              {i > 0 && ', '}
              <Link href={TRANSFER_ROUTES.detail(p.id)} className="underline">
                {p.number ?? 'retorno'}
              </Link>{' '}
              ({STATUS_LABEL[p.status as TransferStatus] ?? p.status}
              {p.returnReason ? ` · ${TRANSFER_RETURN_REASON_LABEL[p.returnReason]}` : ''})
            </span>
          ))}
          . As quantidades já devolvidas não podem ser devolvidas de novo.
        </Alert>
      )}
      {nothing ? (
        <Alert tone="error">Não há quantidades por devolver nesta remessa: tudo o que foi recebido já consta de retornos à origem.</Alert>
      ) : (
        <TransferReturnForm source={source} />
      )}
    </div>
  );
}
