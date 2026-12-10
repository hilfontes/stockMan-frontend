import { Settings2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { ROUTES } from '@/constants/routes';
import { NotificationList } from '@/features/notifications/components/NotificationList';
import { getNotifications, parseNotificationFilters } from '@/features/notifications/queries';
import { cn, formatNumber, type SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Notificações' };

const FILTERS = [
  { key: 'todas', label: 'Todas', href: ROUTES.notifications },
  { key: 'nao-lidas', label: 'Não lidas', href: `${ROUTES.notifications}?filtro=nao-lidas` },
] as const;

/** 00-visao-geral 5.2.4 — todas as notificações do utilizador. */
export default async function NotificationsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const filters = parseNotificationFilters(await searchParams);
  const data = await getNotifications(filters);
  const active = filters.unread ? 'nao-lidas' : 'todas';

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Notificações"
        description="Avisos das remessas, requisições, aprovações, stock e validades que lhe dizem respeito"
        actions={
          <Link href={`${ROUTES.profile}/notificacoes`} className={buttonVariants({ variant: 'secondary' })}>
            <Settings2 aria-hidden /> Preferências de email
          </Link>
        }
      />
      <nav aria-label="Filtrar notificações" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const selected = f.key === active;
          return (
            <Link
              key={f.key}
              href={f.href}
              aria-current={selected ? 'page' : undefined}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                selected ? 'border-foreground bg-foreground text-background' : 'border-border bg-surface text-foreground hover:bg-surface-muted',
              )}
            >
              {f.label}
              {f.key === 'nao-lidas' && (
                <span className={cn('tabular-nums', selected ? 'text-background/70' : 'text-muted')}>{formatNumber(data.unread)}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <Card>
        {data.items.length === 0 ? (
          <EmptyState
            title={filters.unread ? 'Não tem notificações por ler' : 'Ainda não tem notificações'}
            description="Quando houver remessas para aprovar, produtos sem stock ou lotes a expirar, os avisos aparecem aqui e no sino."
          />
        ) : (
          <NotificationList items={data.items} unread={data.unread} />
        )}
        {data.total > 0 && <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />}
      </Card>
    </div>
  );
}
