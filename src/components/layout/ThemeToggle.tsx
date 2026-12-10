'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore, useTransition } from 'react';
import { updatePreferences } from '@/features/auth/actions/update-preferences';
import { cn } from '@/lib/utils';

const OPTIONS = [
  { value: 'light', label: 'Diurno', icon: Sun },
  { value: 'dark', label: 'Noturno', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
] as const;

const subscribe = () => () => {};

/** UC-S13 — Alternador de tema; a escolha fica guardada no perfil (quando autenticado). */
export function ThemeToggle({ persist = true, className }: { persist?: boolean; className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const [, startTransition] = useTransition();

  return (
    <div role="radiogroup" aria-label="Tema" className={cn('inline-flex rounded-lg border border-border bg-surface p-0.5', className)}>
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            title={label}
            onClick={() => {
              setTheme(value);
              if (persist) startTransition(() => void updatePreferences({ theme: value }));
            }}
            className={cn(
              'grid size-7 place-items-center rounded-md text-muted transition-colors hover:text-foreground',
              active && 'bg-primary-soft text-link',
            )}
          >
            <Icon className="size-4" aria-hidden />
            <span className="sr-only">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
