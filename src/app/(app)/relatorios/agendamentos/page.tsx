import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ROUTES } from '@/constants/routes';
import { ScheduleList } from '@/features/reports/components/ScheduleList';
import { getReportSchedules } from '@/features/reports/queries/get-reports';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Agendamentos de relatórios' };

/** UC-S12 A1 — Agendamentos (próprios; o Super Admin vê os da Organização). */
export default async function ReportSchedulesPage() {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR', 'VIEWER');
  const schedules = await getReportSchedules();
  const superAdmin = session.user.role === 'SUPER_ADMIN';
  return (
    <div className="space-y-5">
      <PageHeader
        title="Agendamentos de relatórios"
        description={`Envio periódico por email (hora de ${schedules[0]?.timeZone ?? 'Africa/Luanda'}).${superAdmin ? ' Inclui os agendamentos de todos os utilizadores da Organização.' : ''}`}
        actions={
          <Link href={ROUTES.reports} className={buttonVariants({ variant: 'secondary' })}>
            <ArrowLeft aria-hidden /> Relatórios
          </Link>
        }
      />
      <Card>
        {schedules.length ? (
          <ScheduleList schedules={schedules} showOwner={superAdmin} />
        ) : (
          <EmptyState title="Sem agendamentos" description='Abra um relatório e use "Agendar" para o receber periodicamente por email.' />
        )}
      </Card>
    </div>
  );
}
