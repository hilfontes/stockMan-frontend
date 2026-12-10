import { LogIn } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { AuditStats } from '../types';
import { describeUserAgent, formatAuditDateTime } from './audit-ui';

interface LastLoginsProps {
  logins: AuditStats['lastLogins'];
  timeZone: string;
  /** Link para a lista filtrada por utilizador (null = sem link) */
  userHref?: (userId: string) => string;
  showAll?: string;
}

/** UC-A05 recomendação 4 — "Últimos Acessos". */
export function LastLogins({ logins, timeZone, userHref, showAll }: LastLoginsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LogIn className="size-4 text-link" aria-hidden /> Últimos acessos
        </CardTitle>
        {showAll && (
          <Link href={showAll} className="text-sm text-link hover:underline">
            Ver todos
          </Link>
        )}
      </CardHeader>
      <CardContent className="pt-3">
        {logins.length === 0 ? (
          <p className="text-sm text-muted">Sem logins registados.</p>
        ) : (
          <ul className="divide-y divide-border">
            {logins.map((l) => {
              const name = l.userName ?? l.userEmail ?? 'Utilizador';
              return (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm">
                  <div className="min-w-0">
                    {userHref && l.userId ? (
                      <Link href={userHref(l.userId)} className="font-medium text-link hover:underline">
                        {name}
                      </Link>
                    ) : (
                      <span className="font-medium">{name}</span>
                    )}
                    <p className="truncate text-xs text-muted">
                      {l.userEmail} · {describeUserAgent(l.userAgent)}
                    </p>
                  </div>
                  <div className="text-right text-xs text-muted tabular-nums">
                    <p>{formatAuditDateTime(l.createdAt, timeZone)}</p>
                    <p>{l.ip ?? '—'}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
