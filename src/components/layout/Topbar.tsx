'use client';

import { Menu, Search } from 'lucide-react';
import Form from 'next/form';
import { useEffect, useRef } from 'react';
import { ROUTES } from '@/constants/routes';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { ThemeToggle } from './ThemeToggle';

interface TopbarProps {
  onOpenMenu: () => void;
  showSearch: boolean;
}

/** 00-visao-geral 5.2 — pesquisa global (Ctrl+K), tema, idioma e notificações. */
export function Topbar({ onOpenMenu, showSearch }: TopbarProps) {
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur lg:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        className="rounded-md p-2 text-muted hover:bg-surface-muted lg:hidden"
        aria-label="Abrir menu"
      >
        <Menu className="size-5" />
      </button>

      {showSearch && (
        <Form action={ROUTES.stock} className="relative max-w-md flex-1" role="search">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <label htmlFor="global-search" className="sr-only">
            Pesquisar
          </label>
          <input
            ref={searchRef}
            id="global-search"
            name="search"
            type="search"
            placeholder="Pesquisar produtos, SKU, código de barras…"
            className="h-9 w-full rounded-lg border border-border bg-surface-muted/60 pr-14 pl-9 text-sm placeholder:text-muted focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-ring"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-border bg-surface px-1.5 text-[10px] text-muted sm:block">
            Ctrl K
          </kbd>
        </Form>
      )}

      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle className="hidden sm:inline-flex" />
        <span className="hidden rounded-lg border border-border px-2 py-1 text-xs font-medium text-muted sm:inline" title="Idioma">
          PT
        </span>
        <NotificationBell />
      </div>
    </header>
  );
}

