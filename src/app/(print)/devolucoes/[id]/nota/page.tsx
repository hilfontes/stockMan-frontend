import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { buttonVariants } from '@/components/ui/button';
import { DOCUMENT_TYPE_LABEL } from '@/features/receipts/labels';
import type { SupplierDocumentType } from '@/features/receipts/types';
import { PrintNoteButton } from '@/features/returns/components/PrintNoteButton';
import { copyLabel, RETURN_REASON_LABEL } from '@/features/returns/labels';
import { getSupplierReturn } from '@/features/returns/queries/get-returns';
import { RETURN_ROUTES } from '@/features/returns/routes';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';
import { formatDate, formatDateTime, formatMoney, formatQuantity } from '@/lib/utils';

export const metadata: Metadata = { title: 'Nota de Devolução' };

/** UC-T10 6 — Nota de Devolução a fornecedor (A4, imprimível). */
export default async function ReturnNotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [session, detail] = await Promise.all([
    getSession(),
    getSupplierReturn(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
  ]);
  if (!detail.actions.includes('PRINT')) redirect(RETURN_ROUTES.detail(id));
  const r = detail.ret;
  const point = detail.point;
  const supplier = detail.supplier;
  const currency = session.organization?.currency ?? point.currency;
  const host = (await headers()).get('host') ?? 'localhost:3000';
  const proto = host.startsWith('localhost') ? 'http' : 'https';
  const qr = await QRCode.toString(`${proto}://${host}${RETURN_ROUTES.detail(id)}`, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });

  return (
    <div className="mx-auto max-w-[210mm] p-4 print:p-0">
      <div className="mb-4 flex items-center justify-between gap-2 print:hidden">
        <Link href={RETURN_ROUTES.detail(id)} className={buttonVariants({ variant: 'secondary' })}>
          <ArrowLeft aria-hidden /> Voltar à devolução
        </Link>
        <PrintNoteButton returnId={id} />
      </div>

      <article className="min-h-[297mm] bg-white p-[12mm] text-sm shadow print:min-h-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-slate-900 pb-4">
          <div>
            <p className="text-xs text-slate-500">{session.organization?.name}</p>
            <h1 className="text-2xl font-bold tracking-tight">Nota de Devolução</h1>
            <p className="mt-1 font-mono text-lg">{r.number}</p>
            <p className="text-xs text-slate-600">
              Devolução a fornecedor · Motivo: {RETURN_REASON_LABEL[r.reason]} · {copyLabel(r.printCount)}
            </p>
          </div>
          <div className="size-24 shrink-0" aria-label="Código QR da devolução" role="img" dangerouslySetInnerHTML={{ __html: qr }} />
        </header>

        <section className="mt-4 grid grid-cols-2 gap-4">
          <div className="rounded border border-slate-300 p-3">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Remetente</p>
            <p className="mt-1 font-semibold">{point.businessUnitName}</p>
            {point.businessUnitNif && <p className="text-xs">NIF {point.businessUnitNif}</p>}
            <p className="mt-1 text-sm">
              {point.name} ({point.code})
            </p>
            {(point.address ?? point.businessUnitAddress) && <p className="text-xs text-slate-600">{point.address ?? point.businessUnitAddress}</p>}
            {point.phone && <p className="text-xs text-slate-600">Tel. {point.phone}</p>}
          </div>
          <div className="rounded border border-slate-300 p-3">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Fornecedor / Destinatário</p>
            <p className="mt-1 font-semibold">{supplier.name}</p>
            <p className="text-xs">
              NIF {supplier.nif} · Cód. {supplier.code}
            </p>
            {supplier.address && <p className="mt-1 text-xs text-slate-600">{supplier.address}</p>}
            {(supplier.phone || supplier.email) && <p className="text-xs text-slate-600">{[supplier.phone && `Tel. ${supplier.phone}`, supplier.email].filter(Boolean).join(' · ')}</p>}
            {supplier.contactName && <p className="text-xs text-slate-600">Contacto: {supplier.contactName}</p>}
          </div>
        </section>

        <section className="mt-4 grid grid-cols-4 gap-3 text-xs">
          <div>
            <p className="text-slate-500">Data de saída</p>
            <p className="font-medium">{formatDateTime(r.shippedAt)}</p>
          </div>
          <div>
            <p className="text-slate-500">Receção original</p>
            <p className="font-medium">{detail.receipt?.number ?? '—'}</p>
          </div>
          <div>
            <p className="text-slate-500">Documento do fornecedor</p>
            <p className="font-medium">
              {detail.receipt?.documentNumber
                ? `${detail.receipt.documentType ? DOCUMENT_TYPE_LABEL[detail.receipt.documentType as SupplierDocumentType] : ''} ${detail.receipt.documentNumber}`.trim()
                : '—'}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Aprovada</p>
            <p className="font-medium">{r.approvedAt ? `${formatDate(r.approvedAt)}${r.users.approvedBy ? ` · ${r.users.approvedBy.name}` : ''}` : '—'}</p>
          </div>
        </section>

        <table className="mt-5 w-full border-collapse text-xs">
          <thead>
            <tr className="border-y border-slate-900 text-left">
              <th className="py-1.5 pr-2">#</th>
              <th className="py-1.5 pr-2">SKU</th>
              <th className="py-1.5 pr-2">Produto</th>
              <th className="py-1.5 pr-2">Lote / Validade</th>
              <th className="py-1.5 pr-2 text-right">Quantidade</th>
              <th className="py-1.5 pr-2">Un.</th>
              <th className="py-1.5 pr-2 text-right">Custo unit.</th>
              <th className="py-1.5 text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            {r.lines.map((l) => (
              <tr key={l.id} className="border-b border-slate-200 align-top">
                <td className="py-1.5 pr-2">{l.lineNo}</td>
                <td className="py-1.5 pr-2 font-mono">{l.product.sku}</td>
                <td className="py-1.5 pr-2">
                  {l.product.name}
                  {l.notes && <span className="block text-[10px] text-slate-500 italic">{l.notes}</span>}
                </td>
                <td className="py-1.5 pr-2">{l.lotNumber ? `${l.lotNumber} · ${formatDate(l.expiryDate)}` : '—'}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{formatQuantity(l.quantity)}</td>
                <td className="py-1.5 pr-2">{l.product.unitCode}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{formatMoney(l.unitCost, currency, 2)}</td>
                <td className="py-1.5 text-right tabular-nums">{formatMoney(l.value, currency, 2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-900 font-medium">
              <td colSpan={4} className="py-1.5">
                {detail.totals.lines} linha(s)
              </td>
              <td className="py-1.5 pr-2 text-right tabular-nums">{formatQuantity(detail.totals.quantity)}</td>
              <td colSpan={2} className="py-1.5 pr-2 text-right">
                Total
              </td>
              <td className="py-1.5 text-right tabular-nums">{formatMoney(detail.totals.value, currency, 2)}</td>
            </tr>
          </tfoot>
        </table>

        {r.notes && (
          <p className="mt-4 text-xs">
            <span className="text-slate-500">Observações: </span>
            {r.notes}
          </p>
        )}

        <section className="mt-12 grid grid-cols-3 gap-6 text-center text-xs">
          {['Expedido por', 'Transportado por', 'Recebido pelo fornecedor'].map((label, i) => (
            <div key={label}>
              <div className="h-12 border-b border-slate-400" />
              <p className="mt-1 font-medium">{label}</p>
              <p className="text-slate-500">{i === 0 ? (r.users.shippedBy?.name ?? '') : 'Nome, data e assinatura'}</p>
            </div>
          ))}
        </section>

        <footer className="mt-10 border-t border-slate-200 pt-2 text-[10px] text-slate-500">
          Documento interno de devolução de mercadoria emitido pelo StockMan — não constitui documento fiscal. A regularização (nota de crédito ou substituição) é da
          responsabilidade do fornecedor. Impresso em {formatDateTime(new Date())}.
        </footer>
      </article>
    </div>
  );
}
