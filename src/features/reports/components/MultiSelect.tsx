'use client';

import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Checkbox, Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface MultiOption {
  id: string;
  label: string;
  /** Rótulo do grupo (ex.: UN do ponto) */
  group?: string;
  indent?: boolean;
}

interface MultiSelectProps {
  label: string;
  /** Texto quando nada está escolhido (ex.: "Todas as UN") */
  allLabel: string;
  options: MultiOption[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  className?: string;
}

/** Seleção múltipla compacta (lista com caixas de verificação); vazio = todos. */
export function MultiSelect({ label, allLabel, options, value, onChange, disabled, className }: MultiSelectProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const selected = options.filter((o) => value.includes(o.id));
  const summary = selected.length === 0 ? allLabel : selected.length === 1 ? (selected[0]?.label ?? allLabel) : `${selected.length} selecionados`;
  const term = search.trim().toLowerCase();
  const visible = term ? options.filter((o) => o.label.toLowerCase().includes(term) || o.group?.toLowerCase().includes(term)) : options;
  const toggle = (optionId: string) => onChange(value.includes(optionId) ? value.filter((v) => v !== optionId) : [...value, optionId]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-sm text-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="truncate">{summary}</span>
        <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden />
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-72 max-w-[90vw] rounded-lg border border-border bg-surface p-2 shadow-xl">
          {options.length > 8 && (
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filtrar…" className="mb-2 h-8" aria-label={`Filtrar ${label.toLowerCase()}`} autoFocus />
          )}
          <div id={`${id}-list`} role="listbox" aria-multiselectable className="max-h-64 overflow-y-auto">
            <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-muted">
              <Checkbox checked={value.length === 0} onChange={() => onChange([])} />
              <span className="font-medium">{allLabel}</span>
            </label>
            {visible.map((o, i) => {
              const header = o.group && o.group !== visible[i - 1]?.group ? o.group : null;
              return (
                <div key={o.id}>
                  {header && <p className="px-2 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-muted uppercase">{header}</p>}
                  <label className={cn('flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-muted', o.indent && 'pl-6')}>
                    <Checkbox checked={value.includes(o.id)} onChange={() => toggle(o.id)} />
                    <span className="truncate">{o.label}</span>
                  </label>
                </div>
              );
            })}
            {!visible.length && <p className="px-2 py-2 text-sm text-muted">Sem resultados</p>}
          </div>
        </div>
      )}
    </div>
  );
}
