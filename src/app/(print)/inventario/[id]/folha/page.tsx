import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { PrintButton } from '@/features/inventory/components/PrintButton';
import { STATUS_LABEL, TYPE_LABEL } from '@/features/inventory/labels';
import { getInventory } from '@/features/inventory/queries/get-inventories';
import { INVENTORY_ROUTES } from '@/features/inventory/routes';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';
import { formatDate, formatDateTime, formatQuantity } from '@/lib/utils';

export const metadata: Metadata = { title: 'Folha de Contagem' };

/** UC-S08 5.2 — folha de contagem para impressão (A4); a quantidade do sistema só aparece se não for às cegas. */
export default async function CountSheetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [session, detail] = await Promise.all([
    getSession(),
    getInventory(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
  ]);
  const inv = detail.inventory;
  // Na folha nunca se mostra a quantidade do sistema numa contagem às cegas (é entregue aos contadores).
  const showSystem = !inv.blindCount && detail.systemVisible && inv.status !== 'DRAFT';
  const lines = detail.recountMode ? detail.lines.filter((l) => l.recount) : detail.lines;

  return (
    <div className="mx-auto max-w-[210mm] p-4 print:p-0">
      <div className="mb-4 flex items-center justify-between gap-2 print:hidden">
        <Link href={INVENTORY_ROUTES.detail(id)} className={buttonVariants({ variant: 'secondary' })}>
          <ArrowLeft aria-hidden /> Voltar ao inventário
        </Link>
        <PrintButton />
      </div>

      <article className="min-h-[297mm] bg-white p-[12mm] text-sm shadow print:min-h-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-slate-900 pb-4">
          <div>
            <p className="text-xs text-slate-500">{session.organization?.name}</p>
            <h1 className="text-2xl font-bold tracking-tight">Folha de Contagem{detail.recountMode ? ' — Recontagem' : ''}</h1>
            <p className="mt-1 font-mono text-lg">{inv.number}</p>
            <p className="text-xs text-slate-600">
              {TYPE_LABEL[inv.type]} · {STATUS_LABEL[inv.status]}
              {inv.blindCount && ' · Contagem às cegas'}
            </p>
          </div>
          <div className="text-right text-xs">
            <p className="font-semibold">{detail.point.name}</p>
            <p className="text-slate-600">
              {detail.point.code} · {detail.point.businessUnitName}
            </p>
            <p className="mt-2 text-slate-500">Data prevista</p>
            <p className="font-medium">{formatDate(inv.plannedDate ?? inv.createdAt)}</p>
          </div>
        </header>

        {inv.description && <p className="mt-3 text-xs">{inv.description}</p>}

        <table className="mt-5 w-full border-collapse text-xs">
          <thead>
            <tr className="border-y border-slate-900 text-left">
              <th className="py-1.5 pr-2">#</th>
              <th className="py-1.5 pr-2">SKU</th>
              <th className="py-1.5 pr-2">Produto</th>
              <th className="py-1.5 pr-2">Lote</th>
              <th className="py-1.5 pr-2">Validade</th>
              <th className="py-1.5 pr-2">Un.</th>
              {showSystem && <th className="py-1.5 pr-2 text-right">Sistema</th>}
              <th className="w-28 py-1.5 text-right">Contado</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-b border-slate-200 break-inside-avoid">
                <td className="py-2 pr-2 tabular-nums">{l.lineNo}</td>
                <td className="py-2 pr-2 font-mono">{l.product.sku}</td>
                <td className="py-2 pr-2">{l.product.name}</td>
                <td className="py-2 pr-2">{l.lotNumber ?? (l.product.tracksExpiry ? 'Sem lote' : '—')}</td>
                <td className="py-2 pr-2">{l.expiryDate ? formatDate(l.expiryDate) : '—'}</td>
                <td className="py-2 pr-2">{l.product.unitCode}</td>
                {showSystem && <td className="py-2 pr-2 text-right tabular-nums">{l.systemQty === null ? '' : formatQuantity(l.systemQty)}</td>}
                <td className="py-2 text-right">
                  <span className="inline-block h-5 w-24 border-b border-slate-400" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-600">{lines.length} linha(s). Registe aqui produtos encontrados que não constam da lista:</p>
        <div className="mt-2 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-5 border-b border-slate-300" />
          ))}
        </div>

        <section className="mt-12 grid grid-cols-2 gap-8 text-center text-xs">
          {['Contado por', 'Verificado por'].map((label) => (
            <div key={label}>
              <div className="h-12 border-b border-slate-400" />
              <p className="mt-1 font-medium">{label}</p>
              <p className="text-slate-500">Nome, data e assinatura</p>
            </div>
          ))}
        </section>

        <footer className="mt-10 border-t border-slate-200 pt-2 text-[10px] text-slate-500">
          Documento interno de contagem emitido pelo StockMan. Impresso em {formatDateTime(new Date())}.
        </footer>
      </article>
    </div>
  );
}
