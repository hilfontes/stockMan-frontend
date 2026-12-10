'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import type { NavSection } from '@/constants/navigation';
import type { NavBadges } from '@/features/dashboard/types';
import { cn } from '@/lib/utils';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

const SIDEBAR_KEY = 'sm-sidebar';
const SIDEBAR_EVENT = 'sm-sidebar-change';

/** Preferência do menu recolhido guardada no browser (sem setState em efeitos). */
function subscribeSidebar(onChange: () => void) {
  window.addEventListener(SIDEBAR_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(SIDEBAR_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readSidebar(): boolean {
  return window.localStorage.getItem(SIDEBAR_KEY) === 'collapsed';
}

interface AppShellProps {
  sections: NavSection[];
  badges: Promise<NavBadges> | null;
  contextSelector: ReactNode;
  userMenu: ReactNode;
  showSearch: boolean;
  children: ReactNode;
}

/** Layout base autenticado: menu lateral recolhível + menu "hambúrguer" em ecrãs pequenos. */
export function AppShell({ sections, badges, contextSelector, userMenu, showSearch, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const collapsed = useSyncExternalStore(subscribeSidebar, readSidebar, () => false);
  const toggleCollapsed = () => {
    window.localStorage.setItem(SIDEBAR_KEY, collapsed ? 'expanded' : 'collapsed');
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  };

  const sidebar = (isCollapsed: boolean) => (
    <Sidebar
      sections={sections}
      badges={badges}
      contextSelector={contextSelector}
      userMenu={userMenu}
      collapsed={isCollapsed}
      onToggleCollapsed={toggleCollapsed}
      onNavigate={() => setMobileOpen(false)}
    />
  );

  return (
    <div className="flex min-h-dvh">
      <aside className={cn('sticky top-0 hidden h-dvh shrink-0 lg:block', collapsed ? 'w-[76px]' : 'w-64')}>{sidebar(collapsed)}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-slate-950/50" aria-label="Fechar menu" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85vw]">{sidebar(false)}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={() => setMobileOpen(true)} showSearch={showSearch} />
        <main className="flex-1 px-4 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
