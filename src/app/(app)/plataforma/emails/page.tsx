import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ListFilters } from '@/components/ui/list-filters';
import { Pagination } from '@/components/ui/pagination';
import { EmailOutboxTable } from '@/features/notifications/components/EmailOutboxTable';
import { EMAIL_STATUS } from '@/features/notifications/labels';
import { getOutbox, parseOutboxFilters } from '@/features/notifications/queries';
import type { EmailStatus } from '@/features/notifications/types';
import { requireRole } from '@/lib/auth/session';
import type { SearchParamsRecord } from '@/lib/utils';

export const metadata: Metadata = { title: 'Emails Enviados' };

/** Área da Plataforma — fila de saída de emails (estado, tentativas, erros) e reenvio das falhas. */
export default async function PlatformEmailsPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  await requireRole('PLATFORM_ADMIN');
  const filters = parseOutboxFilters(await searchParams);
  const data = await getOutbox(filters);

  return (
    <div>
      <PageHeader
        title="Emails Enviados"
        description="Todos os emails da plataforma passam por esta fila; as falhas são reenviadas automaticamente até 5 tentativas"
      />
      {data.devMode && (
        <Alert className="mb-4">
          Servidor SMTP não configurado: os emails são gravados em ficheiro no servidor (estado “Gravado”) em vez de serem enviados.
        </Alert>
      )}
      <Card>
        <div className="p-4">
          <ListFilters
            placeholder="Pesquisar destinatário ou assunto"
            selects={[
              {
                name: 'status',
                label: 'Todos os estados',
                options: (Object.keys(EMAIL_STATUS) as EmailStatus[]).map((s) => ({ value: s, label: EMAIL_STATUS[s].label })),
              },
              { name: 'template', label: 'Todos os modelos', options: data.templates.map((t) => ({ value: t, label: t })) },
            ]}
          />
        </div>
        {data.items.length === 0 ? <EmptyState title="Sem emails" description="Não há emails com estes filtros." /> : <EmailOutboxTable items={data.items} />}
        <Pagination total={data.total} page={data.page} pageSize={data.pageSize} />
      </Card>
    </div>
  );
}
