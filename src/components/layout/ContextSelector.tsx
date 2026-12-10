'use client';

import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { useTransition } from 'react';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { setActiveContext } from '@/features/context/actions/set-active-context';
import { cn, initials } from '@/lib/utils';
import type { SessionBusinessUnit } from '@/types/api';

interface ContextSelectorProps {
  organizationName: string;
  businessUnits: SessionBusinessUnit[];
  canSeeAllUnits: boolean;
  active: { businessUnitId?: string; stockPointId?: string; label: string; sublabel: string };
  collapsed?: boolean;
}

/** 00-visao-geral 5.1.2 — UN + ponto ativo; o Super Admin vê também "Todas as UN". */
export function ContextSelector({ organizationName, businessUnits, canSeeAllUnits, active, collapsed }: ContextSelectorProps) {
  const [pending, startTransition] = useTransition();
  const select = (bu?: string, sp?: string) => startTransition(() => setActiveContext({ bu, sp }));
  const isAll = !active.businessUnitId && !active.stockPointId;

  return (
    <DropdownMenu
      align="start"
      className="max-h-[70vh] w-72 overflow-y-auto"
      trigger={({ open, toggle, id }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={id}
          aria-haspopup="menu"
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl border border-border bg-surface p-2 text-left shadow-sm hover:bg-surface-muted',
            collapsed && 'justify-center p-1.5',
          )}
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-link">
            {pending ? <Loader2 className="size-4 animate-spin" /> : initials(active.label)}
          </span>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{active.label}</span>
                <span className="block truncate text-xs text-muted">{active.sublabel}</span>
              </span>
              <ChevronDown className="size-4 text-muted" aria-hidden />
            </>
          )}
        </button>
      )}
    >
      {(close) => (
        <div className="py-1 text-sm">
          <p className="px-2.5 pt-1 pb-2 text-xs font-medium tracking-wide text-muted uppercase">{organizationName}</p>
          {canSeeAllUnits && businessUnits.length > 1 && (
            <ContextOption label="Todas as UN" hint="Agregado da Organização" selected={isAll} onSelect={() => { close(); select(); }} />
          )}
          {businessUnits.map((unit) => (
            <div key={unit.id} className="mt-1 border-t border-border pt-1 first:border-0">
              <ContextOption
                label={unit.name}
                hint={`Todos os ${unit.stockPoints.length} pontos`}
                selected={!active.stockPointId && (active.businessUnitId === unit.id || (isAll && businessUnits.length === 1))}
                onSelect={() => { close(); select(unit.id); }}
              />
              {unit.stockPoints.map((point) => (
                <ContextOption
                  key={point.id}
                  label={point.name}
                  hint={point.code}
                  nested
                  selected={active.stockPointId === point.id}
                  onSelect={() => { close(); select(unit.id, point.id); }}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </DropdownMenu>
  );
}

interface ContextOptionProps {
  label: string;
  hint: string;
  selected: boolean;
  nested?: boolean;
  onSelect: () => void;
}

function ContextOption({ label, hint, selected, nested, onSelect }: ContextOptionProps) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left hover:bg-surface-muted',
        nested && 'pl-6',
        selected && 'bg-primary-soft text-link',
      )}
    >
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate', !nested && 'font-medium')}>{label}</span>
        <span className="block truncate text-xs text-muted">{hint}</span>
      </span>
      {selected && <Check className="size-4" aria-hidden />}
    </button>
  );
}
