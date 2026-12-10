'use client';

import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, use, type ReactNode } from 'react';
import type { NavBadgeKey, NavSection } from '@/constants/navigation';
import type { NavBadges } from '@/features/dashboard/types';
import { cn, formatNumber } from '@/lib/utils';
import { Logo } from './Logo';
import { NAV_ICONS } from './nav-icons';

interface SidebarProps {
  sections: NavSection[];
  badges: Promise<NavBadges> | null;
  contextSelector: ReactNode;
  userMenu: ReactNode;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onNavigate?: () => void;
}

/** Menu lateral agrupado por secções, com badges (00-visao-geral 4 e 5.1). */
export function Sidebar({ sections, badges, contextSelector, userMenu, collapsed, onToggleCollapsed, onNavigate }: SidebarProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col gap-4 border-r border-border bg-surface px-3 py-4">
      <div className={cn('flex items-center justify-between px-1', collapsed && 'justify-center')}>
        <Link href="/" aria-label="StockMan — início" onClick={onNavigate}>
          <Logo compact={collapsed} />
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden rounded-md p-1 text-muted hover:bg-surface-muted hover:text-foreground lg:block"
            aria-label="Recolher menu"
          >
            <ChevronLeft className="size-4" />
          </button>
        )}
      </div>

      {contextSelector}

      <nav aria-label="Menu principal" className="-mx-1 flex-1 space-y-4 overflow-y-auto px-1">
        {sections.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <p className="px-2.5 pb-1 text-xs font-medium text-muted">{section.title}</p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = NAV_ICONS[item.icon];
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground/80 transition-colors hover:bg-surface-muted hover:text-foreground',
                        active && 'bg-primary-soft font-medium text-link hover:bg-primary-soft hover:text-link',
                        collapsed && 'justify-center px-2',
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                      {!collapsed && item.badge && badges && (
                        <Suspense fallback={null}>
                          <NavBadge badges={badges} badgeKey={item.badge} />
                        </Suspense>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {collapsed && (
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="hidden self-center rounded-md p-1 text-muted hover:bg-surface-muted lg:block"
          aria-label="Expandir menu"
        >
          <ChevronLeft className="size-4 rotate-180" />
        </button>
      )}
      <div className="border-t border-border pt-3">{userMenu}</div>
    </div>
  );
}

function NavBadge({ badges, badgeKey }: { badges: Promise<NavBadges>; badgeKey: NavBadgeKey }) {
  const value = use(badges)[badgeKey];
  if (!value) return null;
  return (
    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-muted tabular-nums">
      {formatNumber(value)}
    </span>
  );
}
