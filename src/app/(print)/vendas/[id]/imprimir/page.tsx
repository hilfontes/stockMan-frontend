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

export const metadata: Metadata = { title: 'Fatura' };

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** UC-S16 — Fatura (A4). */
export default async function SaleInvoicePrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireSeller();
  const detail = await getSale(id).catch((error: unknown) => {
    if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  const s = detail.sale;
  const point = detail.point;
  const currency = session.organization?.currency ?? 'AOA';
  const issuer = point.organizationName;
  const contacts = [point.businessUnitPhone && `Tel. ${point.businessUnitPhone}`, point.businessUnitEmail].filter(Boolean).join(' · ');

  // Quadro do IVA: base tributável e imposto por taxa.
  const taxSummary = [...new Set(s.lines.map((l) => l.taxRate))]
    .sort((a, b) => b - a)
    .map((rate) => {
      const lines = s.lines.filter((l) => l.taxRate === rate);
      return { rate, base: r2(lines.reduce((t, l) => t + l.netAmount, 0)), tax: r2(lines.reduce((t, l) => t + l.taxAmount, 0)) };
    });

  return (
    <div className="mx-auto max-w-[210mm] p-4 print:p-0">
      <div className="mb-4 flex items-center justify-between gap-2 print:hidden">
        <Link href={SALE_ROUTES.detail(id)} className={buttonVariants({ variant: 'secondary' })}>
          <ArrowLeft aria-hidden /> Voltar à fatura
        </Link>
        <PrintButton />
      </div>

      <article className="relative min-h-[297mm] bg-white p-[12mm] text-sm shadow print:min-h-0 print:shadow-none">
        {s.status === 'CANCELLED' && (
          <p
            aria-hidden
            className="pointer-events-none absolute top-[110mm] left-1/2 -translate-x-1/2 -rotate-[24deg] rounded-lg border-8 border-red-600/25 px-8 py-2 text-8xl font-black tracking-widest text-red-600/25"
          >
            ANULADA
          </p>
        )}

        <header className="flex items-start justify-between gap-6 border-b-2 border-slate-900 pb-4">
          <div className="max-w-[55%]">
            <p className="text-lg leading-tight font-bold">{issuer}</p>
            {point.businessUnitName !== issuer && <p className="text-sm">{point.businessUnitName}</p>}
            <p className="mt-1 text-xs">NIF {point.businessUnitNif ?? '—'}</p>
            {point.businessUnitAddress && <p className="text-xs text-slate-600">{point.businessUnitAddress}</p>}
            {contacts && <p className="text-xs text-slate-600">{contacts}</p>}
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Original</p>
            <h1 className="text-3xl font-bold tracking-tight">Fatura</h1>
            <p className="mt-1 font-mono text-lg font-semibold">{s.number}</p>
            <p className="text-xs text-slate-600">Data de emissão: {formatDateTime(s.createdAt)}</p>
            <p className="text-xs text-slate-600">
              Local: {point.name} ({point.code})
            </p>
          </div>
        </header>

        {s.status === 'CANCELLED' && (
          <p className="mt-3 rounded border border-red-700 p-2 text-center text-sm font-semibold text-red-700">
            FATURA ANULADA em {formatDateTime(s.cancelledAt)}
            {s.cancellationReason ? ` — Motivo: ${s.cancellationReason}` : ''}
          </p>
        )}

        <section className="mt-4 grid grid-cols-2 gap-4">
          <div className="rounded border border-slate-300 p-3">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Cliente</p>
            <p className="mt-1 font-semibold">{s.customerName}</p>
            <p className="text-xs">NIF {s.customerNif ?? 'Consumidor final'}</p>
            {s.customerPhone && <p className="text-xs text-slate-600">Tel. {s.customerPhone}</p>}
          </div>
          <div className="rounded border border-slate-300 p-3 text-xs">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Condições</p>
            <p className="mt-1">Pagamento: {PAYMENT_LABEL[s.paymentMethod]}</p>
            <p>Moeda: {currency}</p>
            <p>{s.pricesIncludeTax ? 'Preços com IVA incluído' : 'Preços sem IVA'}</p>
          </div>
        </section>

        <table className="mt-5 w-full border-collapse text-xs">
          <thead>
            <tr className="border-y border-slate-900 text-left">
              <th className="py-1.5 pr-2">Código</th>
              <th className="py-1.5 pr-2">Descrição</th>
              <th className="py-1.5 pr-2 text-right">Qtd.</th>
              <th className="py-1.5 pr-2 text-right">Preço unit.</th>
              <th className="py-1.5 pr-2 text-right">Desc.</th>
              <th className="py-1.5 pr-2 text-right">IVA</th>
              <th className="py-1.5 text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            {s.lines.map((l) => (
              <tr key={l.id} className="border-b border-slate-200 align-top">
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

        <section className="mt-5 flex items-start justify-between gap-6">
          <table className="border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-400 text-left">
                <th className="py-1 pr-4">Taxa de IVA</th>
                <th className="py-1 pr-4 text-right">Incidência</th>
                <th className="py-1 text-right">Valor do IVA</th>
              </tr>
            </thead>
            <tbody>
              {taxSummary.map((t) => (
                <tr key={t.rate}>
                  <td className="py-0.5 pr-4">{formatNumber(t.rate, 2)}%</td>
                  <td className="py-0.5 pr-4 text-right tabular-nums">{formatMoney(t.base, currency, 2)}</td>
                  <td className="py-0.5 text-right tabular-nums">{formatMoney(t.tax, currency, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="grid min-w-[75mm] grid-cols-[1fr_auto] gap-y-1 text-sm">
            {s.discountTotal > 0 && (
              <>
                <dt className="text-slate-600">Descontos</dt>
                <dd className="pl-6 text-right tabular-nums">{formatMoney(s.discountTotal, currency, 2)}</dd>
              </>
            )}
            <dt className="text-slate-600">Total sem IVA</dt>
            <dd className="pl-6 text-right tabular-nums">{formatMoney(s.netTotal, currency, 2)}</dd>
            <dt className="text-slate-600">Total do IVA</dt>
            <dd className="pl-6 text-right tabular-nums">{formatMoney(s.taxTotal, currency, 2)}</dd>
            <dt className="border-t-2 border-slate-900 pt-1 text-base font-bold">Total a pagar</dt>
            <dd className="border-t-2 border-slate-900 pt-1 pl-6 text-right text-base font-bold tabular-nums">{formatMoney(s.total, currency, 2)}</dd>
          </dl>
        </section>

        {s.notes && <p className="mt-4 text-xs whitespace-pre-line text-slate-600">Observações: {s.notes}</p>}

        <footer className="mt-10 border-t border-slate-300 pt-3 text-[10px] text-slate-500">
          Fatura {s.number} emitida por {s.users.createdBy?.name ?? '—'} em {point.name}. Os bens foram colocados à disposição do cliente na data de emissão.
        </footer>
      </article>
    </div>
  );
}
