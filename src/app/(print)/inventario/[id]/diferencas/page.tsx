import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { PrintButton } from '@/features/inventory/components/PrintButton';
import { formatDiffPct, formatSignedMoney, formatSignedQty } from '@/features/inventory/format';
import { STATUS_LABEL, TYPE_LABEL } from '@/features/inventory/labels';
import { getInventory } from '@/features/inventory/queries/get-inventories';
import { INVENTORY_ROUTES } from '@/features/inventory/routes';
import { isApiError } from '@/lib/api/errors';
import { getSession } from '@/lib/auth/session';
import { formatDate, formatDateTime, formatMoney, formatQuantity, param, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Relatório de Diferenças' };

/** UC-S08 7 / UC-S12 — relatório de diferenças de inventário (A4, impressão/PDF). */
export default async function DifferencesReportPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParamsRecord> }) {
  const { id } = await params;
  const all = param(await searchParams, 'todas') === '1';
  const [session, detail] = await Promise.all([
    getSession(),
    getInventory(id).catch((error: unknown) => {
      if (isApiError(error) && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }),
  ]);
  const inv = detail.inventory;
  const totals = detail.totals.reconciliation;
  if (!detail.systemVisible || !totals || !['REVIEW', 'PENDING_APPROVAL', 'REGULARIZED'].includes(inv.status)) redirect(INVENTORY_ROUTES.detail(id));
  const currency = detail.point.currency;
  const lines = all ? detail.lines : detail.lines.filter((l) => Math.abs(l.diffQty ?? 0) > 1e-9);

  return (
    <div className="mx-auto max-w-[297mm] p-4 print:p-0">
      <div className="mb-4 flex items-center justify-between gap-2 print:hidden">
        <Link href={INVENTORY_ROUTES.detail(id)} className={buttonVariants({ variant: 'secondary' })}>
          <ArrowLeft aria-hidden /> Voltar ao inventário
        </Link>
        <div className="flex gap-2">
          <Link href={`${INVENTORY_ROUTES.differences(id)}${all ? '' : '?todas=1'}`} className={buttonVariants({ variant: 'secondary' })}>
            {all ? 'Só linhas com diferença' : 'Todas as linhas'}
          </Link>
          <PrintButton />
        </div>
      </div>

      <article className="bg-white p-[10mm] text-sm shadow print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-slate-900 pb-4">
          <div>
            <p className="text-xs text-slate-500">{session.organization?.name}</p>
            <h1 className="text-2xl font-bold tracking-tight">Relatório de Diferenças de Inventário</h1>
            <p className="mt-1 font-mono text-lg">{inv.number}</p>
            <p className="text-xs text-slate-600">
              {TYPE_LABEL[inv.type]} · {STATUS_LABEL[inv.status]} · {detail.point.name} ({detail.point.businessUnitName})
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-right text-xs">
            <dt className="text-slate-500">Contagem</dt>
            <dd>{formatDateTime(inv.startedAt)}</dd>
            <dt className="text-slate-500">Concluída</dt>
            <dd>{formatDateTime(inv.countClosedAt)}</dd>
            <dt className="text-slate-500">Regularizado</dt>
            <dd>{inv.regularizedAt ? `${formatDateTime(inv.regularizedAt)} · ${inv.users.regularizedBy?.name ?? ''}` : '—'}</dd>
            <dt className="text-slate-500">Tolerância</dt>
            <dd>{detail.point.tolerancePct}%</dd>
          </dl>
        </header>

        <section className="mt-4 grid grid-cols-5 gap-3 text-xs">
          {[
            ['Linhas com diferença', `${totals.withDifference} de ${totals.lines}`],
            ['Fora da tolerância', String(totals.flagged)],
            ['Sobras', formatMoney(totals.positiveValue, currency, 2)],
            ['Faltas', formatMoney(totals.negativeValue, currency, 2)],
            ['Total (valor absoluto)', formatMoney(totals.absValue, currency, 2)],
          ].map(([label, value]) => (
            <div key={label} className="rounded border border-slate-300 p-2">
              <p className="text-slate-500">{label}</p>
              <p className="font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </section>

        <table className="mt-5 w-full border-collapse text-xs">
          <thead>
            <tr className="border-y border-slate-900 text-left">
              <th className="py-1.5 pr-2">SKU</th>
              <th className="py-1.5 pr-2">Produto</th>
              <th className="py-1.5 pr-2">Lote / Validade</th>
              <th className="py-1.5 pr-2 text-right">Sistema</th>
              <th className="py-1.5 pr-2 text-right">Contado</th>
              <th className="py-1.5 pr-2 text-right">Dif. (un.)</th>
              <th className="py-1.5 pr-2 text-right">Custo unit.</th>
              <th className="py-1.5 pr-2 text-right">Dif. (valor)</th>
              <th className="py-1.5 pr-2 text-right">Dif. (%)</th>
              <th className="py-1.5 pr-2">Contado por</th>
              <th className="py-1.5">Motivo</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className={`border-b border-slate-200 break-inside-avoid ${l.flagged ? 'font-medium' : ''}`}>
                <td className="py-1.5 pr-2 font-mono">{l.product.sku}</td>
                <td className="py-1.5 pr-2">
                  {l.flagged && '▲ '}
                  {l.product.name}
                </td>
                <td className="py-1.5 pr-2">{l.lotNumber ? `${l.lotNumber} · ${formatDate(l.expiryDate)}` : '—'}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{l.systemQty === null ? '—' : formatQuantity(l.systemQty)}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{l.countedQty === null ? '—' : formatQuantity(l.countedQty)}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{formatSignedQty(l.diffQty)}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{l.unitCost === null ? '—' : formatMoney(l.unitCost, currency, 2)}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{formatSignedMoney(l.diffValue, currency)}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{formatDiffPct(l.diffPct, l.diffQty)}</td>
                <td className="py-1.5 pr-2">{l.countedBy?.name ?? 'Não contada'}</td>
                <td className="py-1.5">{l.reason ?? ''}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-900 font-semibold">
              <td colSpan={7} className="py-1.5">
                {lines.length} linha(s) · ▲ fora da tolerância
              </td>
              <td className="py-1.5 pr-2 text-right tabular-nums">{formatSignedMoney(totals.netValue, currency)}</td>
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>

        <section className="mt-12 grid grid-cols-3 gap-6 text-center text-xs">
          {[
            ['Contagem concluída por', inv.users.countClosedBy?.name ?? ''],
            ['Regularizado por', inv.users.regularizedBy?.name ?? ''],
            ['Aprovado por', inv.users.approvedBy?.name ?? (inv.regularizedAt ? 'Não exigida' : '')],
          ].map(([label, name]) => (
            <div key={label}>
              <div className="h-12 border-b border-slate-400" />
              <p className="mt-1 font-medium">{label}</p>
              <p className="text-slate-500">{name}</p>
            </div>
          ))}
        </section>

        <footer className="mt-8 border-t border-slate-200 pt-2 text-[10px] text-slate-500">
          Emitido pelo StockMan em {formatDateTime(new Date())}.
        </footer>
      </article>
    </div>
  );
}
