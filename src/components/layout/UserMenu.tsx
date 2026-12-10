'use client';

import { ChevronsUpDown, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import Link from 'next/link';
import { DropdownMenu, MenuItem } from '@/components/ui/dropdown-menu';
import { ROLE_LABELS } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import { logout } from '@/features/auth/actions/logout';
import { cn, initials } from '@/lib/utils';
import type { Role } from '@/types/api';
import { ThemeToggle } from './ThemeToggle';

interface UserMenuProps {
  name: string;
  email: string;
  role: Role;
  collapsed?: boolean;
}

/** 00-visao-geral 5.1.4 — avatar, nome e perfil; "O meu perfil", "Segurança", "Tema", "Terminar sessão" (termina a sessão no servidor). */
export function UserMenu({ name, email, role, collapsed }: UserMenuProps) {
  return (
    <DropdownMenu
      align="start"
      side="top"
      className="w-64"
      trigger={({ open, toggle, id }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={id}
          aria-haspopup="menu"
          className={cn('flex w-full items-center gap-2.5 rounded-lg p-2 text-left hover:bg-surface-muted', collapsed && 'justify-center')}
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {initials(name)}
          </span>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{name}</span>
                <span className="block truncate text-xs text-muted">{ROLE_LABELS[role]}</span>
              </span>
              <ChevronsUpDown className="size-4 text-muted" aria-hidden />
            </>
          )}
        </button>
      )}
    >
      {(close) => (
        <div className="space-y-1">
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-muted">{email}</p>
          </div>
          <Link
            href={ROUTES.profile}
            onClick={close}
            role="menuitem"
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm hover:bg-surface-muted [&_svg]:size-4 [&_svg]:text-muted"
          >
            <UserRound /> O meu perfil
          </Link>
          <Link
            href={ROUTES.security}
            onClick={close}
            role="menuitem"
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm hover:bg-surface-muted [&_svg]:size-4 [&_svg]:text-muted"
          >
            <ShieldCheck /> Segurança e sessões
          </Link>
          <div className="flex items-center justify-between px-2.5 py-1.5 text-sm">
            <span>Tema</span>
            <ThemeToggle />
          </div>
          <form action={logout} className="border-t border-border pt-1">
            <MenuItem type="submit" className="text-status-out [&_svg]:text-status-out">
              <LogOut /> Terminar sessão
            </MenuItem>
          </form>
        </div>
      )}
    </DropdownMenu>
  );
}
