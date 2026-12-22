import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { PrintButton } from '@/features/inventory/components/PrintButton';
import { requireSeller } from '@/features/sales/access';
import { PAYMENT_LABEL } from '@/features/sales/labels';
import { getSale } from '@/features/sales/queries/get-sales';
import { SALE_ROUTES } from '@/features/sales/routes';
import { isApiError } from '@/lib/api/errors';
import { formatDateTime, formatMoney, formatNumber, formatQuantity } from '@/lib/utils';

export const metadata: Metadata = { title: 'Documento de Venda' };

/** UC-S16 — Documento de venda (A4). Não é fatura. */
export default async function SalePrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireSeller();
  const detail = await getSale(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  const s = detail.sale;
  const point = detail.point;
  const currency = session.organization?.currency ?? 'AOA';

  return (
    <div className="mx-auto max-w-[210mm] p-4 print:p-0">
      <div className="mb-4 flex items-center justify-between gap-2 print:hidden">
        <Link href={SALE_ROUTES.detail(id)} className={buttonVariants({ variant: 'secondary' })}>
          <ArrowLeft aria-hidden /> Voltar à venda
        </Link>
        <PrintButton />
      </div>

      <article className="min-h-[297mm] bg-white p-[12mm] text-sm shadow print:min-h-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-slate-900 pb-4">
          <div>
            <p className="text-xs text-slate-500">{session.organization?.name}</p>
            <h1 className="text-2xl font-bold tracking-tight">Documento de Venda</h1>
            <p className="mt-1 font-mono text-lg">{s.number}</p>
            <p className="text-xs text-slate-600">{formatDateTime(s.createdAt)}</p>
          </div>
          <div className="max-w-[45%] rounded border-2 border-slate-900 px-3 py-2 text-center text-xs font-semibold uppercase">
            Não serve de fatura
            {s.fiscalDocumentNumber && <span className="mt-1 block font-mono text-[11px] normal-case">Fatura: {s.fiscalDocumentNumber}</span>}
          </div>
        </header>
        {s.status === 'CANCELLED' && (
          <p className="mt-3 rounded border border-red-700 p-2 text-center font-semibold text-red-700 uppercase">
            Venda anulada em {formatDateTime(s.cancelledAt)}
          </p>
        )}

        <section className="mt-4 grid grid-cols-2 gap-4">
          <div className="rounded border border-slate-300 p-3">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Vendedor</p>
            <p className="mt-1 font-semibold">{point.businessUnitName}</p>
            {point.businessUnitNif && <p className="text-xs">NIF {point.businessUnitNif}</p>}
            <p className="mt-1 text-sm">
              {point.name} ({point.code})
            </p>
            {(point.address ?? point.businessUnitAddress) && <p className="text-xs text-slate-600">{point.address ?? point.businessUnitAddress}</p>}
            {point.phone && <p className="text-xs text-slate-600">Tel. {point.phone}</p>}
          </div>
          <div className="rounded border border-slate-300 p-3">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Cliente</p>
            <p className="mt-1 font-semibold">{s.customerName}</p>
            {s.customerNif && <p className="text-xs">NIF {s.customerNif}</p>}
            {s.customerPhone && <p className="text-xs text-slate-600">Tel. {s.customerPhone}</p>}
            <p className="mt-2 text-xs text-slate-600">Pagamento: {PAYMENT_LABEL[s.paymentMethod]}</p>
          </div>
        </section>

        <table className="mt-5 w-full border-collapse text-xs">
          <thead>
            <tr className="border-y border-slate-900 text-left">
              <th className="py-1.5 pr-2">#</th>
              <th className="py-1.5 pr-2">SKU</th>
              <th className="py-1.5 pr-2">Produto</th>
              <th className="py-1.5 pr-2 text-right">Qtd.</th>
              <th className="py-1.5 pr-2 text-right">Preço unit.</th>
              <th className="py-1.5 pr-2 text-right">Desc.</th>
              <th className="py-1.5 pr-2 text-right">IVA</th>
              <th className="py-1.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {s.lines.map((l) => (
              <tr key={l.id} className="border-b border-slate-200 align-top">
                <td className="py-1.5 pr-2">{l.lineNo}</td>
                <td className="py-1.5 pr-2 font-mono">{l.product.sku}</td>
                <td className="py-1.5 pr-2">{l.product.name}</td>
                <td className="py-1.5 pr-2 text-right whitespace-nowrap tabular-nums">
                  {formatQuantity(l.quantity)} {l.product.unitCode}
                </td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{formatMoney(l.unitPrice, currency, 2)}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{l.discountPct > 0 ? `${formatNumber(l.discountPct, 2)}%` : '—'}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{formatNumber(l.taxRate, 2)}%</td>
                <td className="py-1.5 text-right tabular-nums">{formatMoney(l.total, currency, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-4 ml-auto grid max-w-xs grid-cols-2 gap-x-6 gap-y-1 text-sm">
          {s.discountTotal > 0 && (
            <>
              <dt className="text-slate-600">Descontos</dt>
              <dd className="text-right tabular-nums">{formatMoney(s.discountTotal, currency, 2)}</dd>
            </>
          )}
          <dt className="text-slate-600">Valor sem IVA</dt>
          <dd className="text-right tabular-nums">{formatMoney(s.netTotal, currency, 2)}</dd>
          <dt className="text-slate-600">IVA</dt>
          <dd className="text-right tabular-nums">{formatMoney(s.taxTotal, currency, 2)}</dd>
          <dt className="border-t border-slate-900 pt-1 font-bold">Total</dt>
          <dd className="border-t border-slate-900 pt-1 text-right font-bold tabular-nums">{formatMoney(s.total, currency, 2)}</dd>
        </dl>

        {s.notes && <p className="mt-4 text-xs whitespace-pre-line text-slate-600">Observações: {s.notes}</p>}

        <footer className="mt-10 border-t border-slate-300 pt-3 text-[10px] text-slate-500">
          Documento interno de controlo de stock, emitido pelo StockMan por {s.users.createdBy?.name ?? '—'}. Não serve de fatura nem de recibo: a fatura é emitida no
          programa de faturação certificado.
        </footer>
      </article>
    </div>
  );
}
