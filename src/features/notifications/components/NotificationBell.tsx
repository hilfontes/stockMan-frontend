'use client';

import { Bell, CheckCheck } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { markAllNotificationsRead, markNotificationRead } from '../actions';
import type { BellData, NotificationItem } from '../types';
import { notificationIcon, relativeTime } from './notification-meta';

const POLL_MS = 60_000;

/** Contador e últimas notificações (null se a sessão expirou ou sem ligação). */
async function fetchBell(): Promise<BellData | null> {
  try {
    const response = await fetch('/api/notifications', { cache: 'no-store' });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return null;
    return (await response.json()) as BellData;
  } catch {
    return null;
  }
}

/**
 * 00-visao-geral 5.2.4 — sino com contador de notificações por ler. Atualiza ao navegar, ao
 * voltar ao separador e a cada 60 s (route handler /api/notifications).
 */
export function NotificationBell() {
  const pathname = usePathname();
  const router = useRouter();
  const [data, setData] = useState<BellData | null>(null);
  const [pending, startTransition] = useTransition();

  // Sem resposta (sem ligação): mantém o último valor conhecido.
  const load = useCallback(async () => {
    const next = await fetchBell();
    if (next) setData(next);
  }, []);

  // Atualiza ao navegar.
  useEffect(() => {
    let active = true;
    void fetchBell().then((next) => {
      if (active && next) setData(next);
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, POLL_MS);
    const onFocus = () => void load();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  const unread = data?.unread ?? 0;

  const open = (item: NotificationItem, close: () => void) => {
    close();
    startTransition(async () => {
      if (!item.read) await markNotificationRead(item.id);
      if (item.link) router.push(item.link);
      await load();
    });
  };

  const markAll = () =>
    startTransition(async () => {
      await markAllNotificationsRead();
      await load();
      router.refresh();
    });

  return (
    <DropdownMenu
      align="end"
      className="w-[min(24rem,calc(100vw-2rem))] p-0"
      trigger={({ open: isOpen, toggle, id }) => (
        <button
          type="button"
          onClick={() => {
            if (!isOpen) void load();
            toggle();
          }}
          aria-expanded={isOpen}
          aria-controls={id}
          aria-haspopup="menu"
          aria-label={unread ? `Notificações: ${unread} por ler` : 'Notificações'}
          className="relative grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground"
        >
          <Bell className="size-5" aria-hidden />
          {unread > 0 && (
            <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-status-out px-1 text-[10px] leading-4 font-semibold text-white">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </button>
      )}
    >
      {(close) => (
        <div className={cn(pending && 'opacity-70')}>
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
            <p className="text-sm font-semibold">Notificações</p>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline">
                <CheckCheck className="size-3.5" aria-hidden /> Marcar todas como lidas
              </button>
            )}
          </div>
          {data === null ? (
            <p className="px-3 py-6 text-center text-sm text-muted">A carregar…</p>
          ) : data.items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted">Não tem notificações.</p>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto py-1">
              {data.items.map((item) => {
                const Icon = notificationIcon(item.type);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => open(item, close)}
                      className={cn('flex w-full gap-3 px-3 py-2 text-left hover:bg-surface-muted', !item.read && 'bg-primary-soft/40')}
                    >
                      <Icon className={cn('mt-0.5 size-4 shrink-0', item.priority === 'HIGH' ? 'text-status-out' : 'text-muted')} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className={cn('block truncate text-sm', !item.read && 'font-semibold')}>{item.title}</span>
                        {item.body && <span className="line-clamp-2 text-xs text-muted">{item.body}</span>}
                        <span className="mt-0.5 block text-[11px] text-muted">{relativeTime(item.createdAt)}</span>
                      </span>
                      {!item.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Por ler" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="border-t border-border p-1">
            <Link href={ROUTES.notifications} onClick={close} className="block rounded-md px-3 py-2 text-center text-sm font-medium text-link hover:bg-surface-muted">
              Ver todas
            </Link>
          </div>
        </div>
      )}
    </DropdownMenu>
  );
}
