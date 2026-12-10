'use client';

import { CheckCheck, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { cn, formatDateTime } from '@/lib/utils';
import { markAllNotificationsRead, markNotificationRead } from '../actions';
import type { NotificationItem } from '../types';
import { notificationIcon, relativeTime } from './notification-meta';

/** Página de notificações: cada linha abre o documento e marca como lida. */
export function NotificationList({ items, unread }: { items: NotificationItem[]; unread: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const open = (item: NotificationItem) =>
    startTransition(async () => {
      if (!item.read) await markNotificationRead(item.id);
      if (item.link) router.push(item.link);
      else router.refresh();
    });

  const markAll = () =>
    startTransition(async () => {
      const result = await markAllNotificationsRead();
      if (result?.ok) setMessage({ tone: 'success', text: result.message ?? 'Feito' });
      else if (result) setMessage({ tone: 'error', text: result.error });
      router.refresh();
    });

  return (
    <div className={cn(pending && 'opacity-70')}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <p className="text-sm text-muted">{unread === 0 ? 'Todas as notificações estão lidas' : `${unread} por ler`}</p>
        <Button variant="secondary" size="sm" onClick={markAll} disabled={pending || unread === 0}>
          <CheckCheck aria-hidden /> Marcar todas como lidas
        </Button>
      </div>
      {message && (
        <div className="px-4 pb-3">
          <Alert tone={message.tone}>{message.text}</Alert>
        </div>
      )}
      <ul className="divide-y divide-border border-t border-border">
        {items.map((item) => {
          const Icon = notificationIcon(item.type);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => open(item)}
                className={cn('flex w-full gap-3 px-4 py-3 text-left hover:bg-surface-muted', !item.read && 'bg-primary-soft/40')}
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-full',
                    item.priority === 'HIGH' ? 'bg-status-out-soft text-status-out' : 'bg-surface-muted text-muted',
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2">
                    <span className={cn('text-sm', !item.read && 'font-semibold')}>{item.title}</span>
                    {!item.read && <span className="size-2 rounded-full bg-primary" aria-label="Por ler" />}
                  </span>
                  {item.body && <span className="mt-0.5 block text-sm text-muted">{item.body}</span>}
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                    <time dateTime={item.createdAt} title={formatDateTime(item.createdAt)} suppressHydrationWarning>
                      {relativeTime(item.createdAt)}
                    </time>
                    {item.emailed && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="size-3" aria-hidden /> Enviada por email
                      </span>
                    )}
                    {item.link && <span className="text-link">Abrir documento</span>}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
