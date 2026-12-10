'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { AuditCatalog } from '../types';

interface Option {
  id: string;
  name: string;
}

interface AuditFiltersProps {
  from: string;
  to: string;
  catalog: Pick<AuditCatalog, 'actions' | 'categories' | 'severities' | 'results' | 'entityTypes'>;
  /** Super Admin / Consulta com todas as UN: filtro por UN */
  businessUnits?: Option[];
  /** Plataforma: filtro por Organização */
  organizations?: Option[];
  /** Filtros que chegam por link e se mostram como etiquetas removíveis */
  chips: Array<{ key: string; label: string; value: string }>;
}

const FILTER_KEYS = ['from', 'to', 'userId', 'user', 'action', 'category', 'result', 'severity', 'entityType', 'entityId', 'ip', 'search', 'businessUnitId', 'organizationId'];

/** UC-A05 — pesquisa avançada da auditoria (estado no URL). */
export function AuditFilters({ from, to, catalog, businessUnits, organizations, chips }: AuditFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const apply = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    const query = next.toString();
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => {
      const value = data.get(key);
      return typeof value === 'string' && value.trim() ? value.trim() : null;
    };
    apply({ search: text('search'), user: text('user'), ip: text('ip') });
  };

  const hasFilters = FILTER_KEYS.some((key) => params.get(key));
  const category = params.get('category') ?? '';
  const action = params.get('action') ?? '';
  const severity = params.get('severity') ?? '';
  const actions = catalog.actions.filter((a) => !category || category.split(',').includes(a.category));
  const categoriesWithActions = catalog.categories.filter((c) => actions.some((a) => a.category === c.code));
  const knownAction = !action || catalog.actions.some((a) => a.code === action);
  const knownSeverity = !severity || catalog.severities.some((s) => s.code === severity);

  return (
    <div className={cn('space-y-3', pending && 'opacity-70')} aria-busy={pending}>
      <form role="search" onSubmit={onSubmit} className="flex flex-wrap items-center gap-2" key={params.toString()}>
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <label htmlFor="au-search" className="sr-only">
            Pesquisa livre
          </label>
          <Input
            id="au-search"
            name="search"
            type="search"
            maxLength={200}
            defaultValue={params.get('search') ?? ''}
            placeholder="Pesquisar ação, documento, email, detalhes…"
            className="pl-9"
          />
        </div>
        <label htmlFor="au-user" className="sr-only">
          Utilizador (nome ou email)
        </label>
        <Input id="au-user" name="user" maxLength={120} defaultValue={params.get('user') ?? ''} placeholder="Utilizador (nome ou email)" className="w-56" />
        <label htmlFor="au-ip" className="sr-only">
          Endereço IP
        </label>
        <Input id="au-ip" name="ip" maxLength={45} defaultValue={params.get('ip') ?? ''} placeholder="IP" className="w-36" />
        <Button type="submit" variant="secondary">
          Pesquisar
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <label htmlFor="au-from" className="sr-only">
            Data inicial
          </label>
          <Input id="au-from" type="date" className="w-38" value={from} max={to} onChange={(e) => apply({ from: e.target.value || null })} />
          <span className="text-muted" aria-hidden>
            –
          </span>
          <label htmlFor="au-to" className="sr-only">
            Data final
          </label>
          <Input id="au-to" type="date" className="w-38" value={to} min={from} onChange={(e) => apply({ to: e.target.value || null })} />
        </div>

        {organizations && (
          <>
            <label htmlFor="au-org" className="sr-only">
              Organização
            </label>
            <Select id="au-org" className="w-auto max-w-56" value={params.get('organizationId') ?? ''} onChange={(e) => apply({ organizationId: e.target.value || null })}>
              <option value="">Todas as Organizações</option>
              <option value="PLATFORM">Só eventos da plataforma</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </Select>
          </>
        )}

        {businessUnits && businessUnits.length > 1 && (
          <>
            <label htmlFor="au-bu" className="sr-only">
              Unidade de Negócio
            </label>
            <Select id="au-bu" className="w-auto max-w-56" value={params.get('businessUnitId') ?? ''} onChange={(e) => apply({ businessUnitId: e.target.value || null })}>
              <option value="">Toda a Organização</option>
              {businessUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
          </>
        )}

        <label htmlFor="au-category" className="sr-only">
          Categoria
        </label>
        <Select id="au-category" className="w-auto" value={category} onChange={(e) => apply({ category: e.target.value || null, action: null })}>
          <option value="">Todas as categorias</option>
          {category && !catalog.categories.some((c) => c.code === category) && <option value={category}>Várias categorias</option>}
          {catalog.categories.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </Select>

        <label htmlFor="au-action" className="sr-only">
          Ação
        </label>
        <Select id="au-action" className="w-auto max-w-64" value={action} onChange={(e) => apply({ action: e.target.value || null })}>
          <option value="">Todas as ações</option>
          {!knownAction && <option value={action}>{action.includes(',') ? 'Várias ações' : action}</option>}
          {categoriesWithActions.map((c) => (
            <optgroup key={c.code} label={c.label}>
              {actions
                .filter((a) => a.category === c.code)
                .map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </Select>

        <label htmlFor="au-result" className="sr-only">
          Resultado
        </label>
        <Select id="au-result" className="w-auto" value={params.get('result') ?? ''} onChange={(e) => apply({ result: e.target.value || null })}>
          <option value="">Todos os resultados</option>
          {catalog.results.map((r) => (
            <option key={r.code} value={r.code}>
              {r.label}
            </option>
          ))}
        </Select>

        <label htmlFor="au-severity" className="sr-only">
          Criticidade
        </label>
        <Select id="au-severity" className="w-auto" value={severity} onChange={(e) => apply({ severity: e.target.value || null })}>
          <option value="">Todas as criticidades</option>
          {!knownSeverity && <option value={severity}>{severity === 'HIGH,CRITICAL' ? 'Alta e crítica' : 'Várias'}</option>}
          {catalog.severities.map((s) => (
            <option key={s.code} value={s.code}>
              {s.label}
            </option>
          ))}
          {knownSeverity && <option value="HIGH,CRITICAL">Alta e crítica</option>}
        </Select>

        <label htmlFor="au-entity" className="sr-only">
          Tipo de entidade
        </label>
        <Select id="au-entity" className="w-auto max-w-56" value={params.get('entityType') ?? ''} onChange={(e) => apply({ entityType: e.target.value || null, entityId: null })}>
          <option value="">Todas as entidades</option>
          {catalog.entityTypes.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label}
            </option>
          ))}
        </Select>
      </div>

      {(chips.length > 0 || hasFilters) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {chips.map((chip) => (
            <FilterChip key={chip.key} label={chip.label} value={chip.value} onRemove={() => apply({ [chip.key]: null })} />
          ))}
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => apply(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))}>
              <X aria-hidden /> Limpar filtros
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function FilterChip({ label, value, onRemove }: { label: string; value: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-soft py-0.5 pr-1 pl-3 text-xs text-link">
      <span className="text-muted">{label}:</span>
      <span className="max-w-64 truncate font-medium">{value}</span>
      <button
        type="button"
        onClick={onRemove}
        className="rounded-full p-0.5 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
        aria-label={`Remover filtro ${label.toLowerCase()}: ${value}`}
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </span>
  );
}
