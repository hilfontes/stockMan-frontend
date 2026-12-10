import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { buttonVariants } from '@/components/ui/button';
import { PrintGuideButton } from '@/features/transfers/components/PrintGuideButton';
import { TRANSPORT_LABEL, TYPE_LABEL } from '@/features/transfers/labels';
import { getTransfer } from '@/features/transfers/queries/get-transfers';
import { TRANSFER_ROUTES } from '@/features/transfers/routes';
import type { PointDetail } from '@/features/transfers/types';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';
import { formatDate, formatDateTime, formatQuantity } from '@/lib/utils';

export const metadata: Metadata = { title: 'Guia de Remessa' };

function Party({ title, point }: { title: string; point: PointDetail }) {
  return (
    <div className="rounded border border-slate-300 p-3">
      <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">{title}</p>
      <p className="mt-1 font-semibold">{point.businessUnitName}</p>
      {point.businessUnitNif && <p className="text-xs">NIF {point.businessUnitNif}</p>}
      <p className="mt-1 text-sm">
        {point.name} ({point.code})
      </p>
      {(point.address ?? point.businessUnitAddress) && <p className="text-xs text-slate-600">{point.address ?? point.businessUnitAddress}</p>}
      {point.phone && <p className="text-xs text-slate-600">Tel. {point.phone}</p>}
    </div>
  );
}

/** UC-T04 A3 — Guia de Remessa (documento de transporte interno, A4). */
export default async function TransferGuidePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [session, transfer] = await Promise.all([
    getSession(),
    getTransfer(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
  ]);
  if (!transfer.actions.includes('PRINT_GUIDE')) redirect(TRANSFER_ROUTES.detail(id));
  const h = transfer.header;
  const host = (await headers()).get('host') ?? 'localhost:3000';
  const proto = host.startsWith('localhost') ? 'http' : 'https';
  const qr = await QRCode.toString(`${proto}://${host}${TRANSFER_ROUTES.detail(id)}`, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
  const lines = transfer.lines.filter((l) => (l.shippedQty ?? 0) > 0 || transfer.blind);
  const copy = h.guidePrintCount > 0 ? `${h.guidePrintCount + 1}ª via` : 'Original';

  return (
    <div className="mx-auto max-w-[210mm] p-4 print:p-0">
      <div className="mb-4 flex items-center justify-between gap-2 print:hidden">
        <Link href={TRANSFER_ROUTES.detail(id)} className={buttonVariants({ variant: 'secondary' })}>
          <ArrowLeft aria-hidden /> Voltar à remessa
        </Link>
        <PrintGuideButton transferId={id} />
      </div>

      <article className="min-h-[297mm] bg-white p-[12mm] text-sm shadow print:min-h-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-slate-900 pb-4">
          <div>
            <p className="text-xs text-slate-500">{session.organization?.name}</p>
            <h1 className="text-2xl font-bold tracking-tight">Guia de Remessa</h1>
            <p className="mt-1 font-mono text-lg">{h.number}</p>
            <p className="text-xs text-slate-600">
              {TYPE_LABEL[h.type]} · {copy}
            </p>
          </div>
          <div className="size-24 shrink-0" aria-label="Código QR da remessa" role="img" dangerouslySetInnerHTML={{ __html: qr }} />
        </header>

        <section className="mt-4 grid grid-cols-2 gap-4">
          <Party title="Origem / Remetente" point={transfer.origin} />
          <Party title="Destino / Destinatário" point={transfer.destination} />
        </section>

        <section className="mt-4 grid grid-cols-4 gap-3 text-xs">
          <div>
            <p className="text-slate-500">Data de expedição</p>
            <p className="font-medium">{formatDateTime(h.shippedAt)}</p>
          </div>
          <div>
            <p className="text-slate-500">Chegada prevista</p>
            <p className="font-medium">{formatDate(h.expectedArrivalDate)}</p>
          </div>
          <div>
            <p className="text-slate-500">Transporte</p>
            <p className="font-medium">
              {h.transportMode ? TRANSPORT_LABEL[h.transportMode] : '—'}
              {h.carrierName && ` · ${h.carrierName}`}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Matrícula / Motorista</p>
            <p className="font-medium">{[h.vehiclePlate, h.driverName].filter(Boolean).join(' · ') || '—'}</p>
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
              <th className="py-1.5 text-right">Conferido</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) =>
              (l.lots.length ? l.lots.map((lot) => ({ key: `${l.id}-${lot.lotNumber}`, lot: `${lot.lotNumber} · ${formatDate(lot.expiryDate)}`, qty: lot.shippedQty })) : [{ key: l.id, lot: '—', qty: l.shippedQty ?? 0 }]).map(
                (row, index) => (
                  <tr key={row.key} className="border-b border-slate-200">
                    <td className="py-1.5 pr-2">{index === 0 ? l.lineNo : ''}</td>
                    <td className="py-1.5 pr-2 font-mono">{l.product.sku}</td>
                    <td className="py-1.5 pr-2">{l.product.name}</td>
                    <td className="py-1.5 pr-2">{row.lot}</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums">{transfer.blind ? '' : formatQuantity(row.qty)}</td>
                    <td className="py-1.5 pr-2">{l.product.unitCode}</td>
                    <td className="py-1.5 text-right">______</td>
                  </tr>
                ),
              ),
            )}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-900 font-medium">
              <td colSpan={4} className="py-1.5">
                {lines.length} linha(s) · Volumes: {h.volumes ?? '—'}
              </td>
              <td className="py-1.5 pr-2 text-right tabular-nums">{transfer.blind ? '' : formatQuantity(lines.reduce((s, l) => s + (l.shippedQty ?? 0), 0))}</td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>

        {h.notes && (
          <p className="mt-4 text-xs">
            <span className="text-slate-500">Observações: </span>
            {h.notes}
          </p>
        )}

        <section className="mt-12 grid grid-cols-3 gap-6 text-center text-xs">
          {['Expedido por', 'Transportado por', 'Recebido por'].map((label, i) => (
            <div key={label}>
              <div className="h-12 border-b border-slate-400" />
              <p className="mt-1 font-medium">{label}</p>
              <p className="text-slate-500">{i === 0 ? (h.users.shippedBy?.name ?? '') : 'Nome, data e assinatura'}</p>
            </div>
          ))}
        </section>

        <footer className="mt-10 border-t border-slate-200 pt-2 text-[10px] text-slate-500">
          Documento interno de movimentação de stock emitido pelo StockMan — não constitui documento fiscal. Impresso em {formatDateTime(new Date())}.
        </footer>
      </article>
    </div>
  );
}
