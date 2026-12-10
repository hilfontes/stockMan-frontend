import { CalendarClock } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { ReportCatalog } from '@/features/reports/components/ReportCatalog';
import { getReportCatalog, getReportViews } from '@/features/reports/queries/get-reports';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Relatórios' };

/** UC-S12 1–2 — Catálogo de relatórios. */
export default async function ReportsPage() {
  await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR', 'VIEWER');
  const [reports, views] = await Promise.all([getReportCatalog(), getReportViews()]);
  return (
    <div className="space-y-5">
      <PageHeader
        title="Relatórios"
        description="Relatórios de stock, movimentos, remessas, inventário e gestão, com exportação para PDF, Excel e CSV."
        actions={
          <Link href={`${ROUTES.reports}/agendamentos`} className={buttonVariants({ variant: 'secondary' })}>
            <CalendarClock aria-hidden /> Agendamentos
          </Link>
        }
      />
      <ReportCatalog reports={reports} views={views} />
    </div>
  );
}
