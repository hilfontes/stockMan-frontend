import { ArrowLeft, Monitor, Smartphone } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { ChangePasswordForm } from '@/features/auth/components/ChangePasswordForm';
import { EndOtherSessionsButton } from '@/features/auth/components/EndOtherSessionsButton';
import { TwoFactorCard } from '@/features/auth/components/TwoFactorCard';
import { describeUserAgent, formatDuration, isMobileUserAgent } from '@/features/auth/format';
import { SESSION_END_REASON_LABELS } from '@/features/auth/session-messages';
import type { MySession, TwoFactorStatus } from '@/features/auth/types';
import { api } from '@/lib/api/client';
import { getSession } from '@/lib/auth/session';
import { listQueryFrom } from '@/lib/list-query';
import { formatDateTime, toQueryString, type SearchParamsRecord } from '@/lib/utils';
import type { Paginated } from '@/types/api';

export const metadata: Metadata = { title: 'Segurança' };

/** Password, verificação em dois passos (UC-A01) e "As minhas sessões" (UC-A03 3). */
export default async function SecurityPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const session = await getSession();
  const query = listQueryFrom(await searchParams);
  const [twoFactor, sessions] = await Promise.all([
    api.get<TwoFactorStatus>('/auth/2fa'),
    api.get<Paginated<MySession>>(`/auth/sessions${toQueryString({ page: query.page, pageSize: query.pageSize })}`),
  ]);
  const otherActive = sessions.items.some((s) => s.active && !s.current);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href={ROUTES.profile} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> O meu perfil
      </Link>
      <PageHeader title="Segurança" description={session.user.email} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Alterar password</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted">
              Última alteração: {twoFactor.passwordChangedAt ? formatDateTime(twoFactor.passwordChangedAt) : 'sem registo'}. As outras
              sessões abertas são terminadas.
            </p>
            <ChangePasswordForm />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Verificação em dois passos</CardTitle>
          </CardHeader>
          <CardContent>
            <TwoFactorCard status={twoFactor} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>As minhas sessões</CardTitle>
            <p className="mt-1 text-sm text-muted">Histórico de inícios de sessão, dispositivo, endereço IP e motivo do fim.</p>
          </div>
          <EndOtherSessionsButton disabled={!otherActive} />
        </CardHeader>
        <div className="mt-4">
          {sessions.items.length === 0 ? (
            <EmptyState title="Sem sessões registadas" />
          ) : (
            <>
              <Table>
                <THead>
                  <tr>
                    <TH>Dispositivo</TH>
                    <TH>Endereço IP</TH>
                    <TH>Início</TH>
                    <TH>Fim</TH>
                    <TH>Duração</TH>
                    <TH>Estado / motivo</TH>
                  </tr>
                </THead>
                <TBody>
                  {sessions.items.map((s) => {
                    const Icon = isMobileUserAgent(s.userAgent) ? Smartphone : Monitor;
                    return (
                      <TR key={s.id}>
                        <TD>
                          <span className="flex items-center gap-2">
                            <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                            <span>
                              <span className="block font-medium">{describeUserAgent(s.userAgent)}</span>
                              {s.twoFactorMethod && (
                                <span className="block text-xs text-muted">2FA: {s.twoFactorMethod === 'TOTP' ? 'aplicação' : 'código de recuperação'}</span>
                              )}
                            </span>
                          </span>
                        </TD>
                        <TD className="font-mono text-xs">{s.ip ?? '—'}</TD>
                        <TD className="whitespace-nowrap text-muted">{formatDateTime(s.createdAt)}</TD>
                        <TD className="whitespace-nowrap text-muted">{formatDateTime(s.endedAt ?? (s.active ? null : s.expiresAt))}</TD>
                        <TD className="whitespace-nowrap text-muted">{formatDuration(s.durationMinutes)}</TD>
                        <TD>
                          {s.current ? (
                            <Badge tone="info" dot>
                              Sessão atual
                            </Badge>
                          ) : s.active ? (
                            <Badge tone="ok" dot>
                              Ativa
                            </Badge>
                          ) : (
                            <Badge>{s.endReason ? SESSION_END_REASON_LABELS[s.endReason] : 'Expirada (8 horas)'}</Badge>
                          )}
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
              <Pagination total={sessions.total} page={sessions.page} pageSize={sessions.pageSize} />
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
