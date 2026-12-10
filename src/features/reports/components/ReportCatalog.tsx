'use client';

import { BarChart3, Bookmark, Search, Star } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { setReportFavorite } from '../actions/report-actions';
import { THEME_ORDER, type ReportCatalogEntry, type ReportView } from '../types';

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** UC-S12 2 — Catálogo em cartões por tema, com pesquisa, favoritos e "As minhas vistas". */
export function ReportCatalog({ reports, views }: { reports: ReportCatalogEntry[]; views: ReportView[] }) {
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState(() => new Set(reports.filter((r) => r.favorite).map((r) => r.key)));
  const [, startTransition] = useTransition();
  const term = normalize(search.trim());

  const toggle = (key: string) => {
    const next = !favorites.has(key);
    setFavorites((s) => {
      const copy = new Set(s);
      if (next) copy.add(key);
      else copy.delete(key);
      return copy;
    });
    startTransition(async () => {
      const result = await setReportFavorite(key, next);
      if (!result.ok)
        setFavorites((s) => {
          const copy = new Set(s);
          if (next) copy.delete(key);
          else copy.add(key);
          return copy;
        });
    });
  };

  const visible = reports.filter(
    (r) => (!onlyFavorites || favorites.has(r.key)) && (!term || normalize(`${r.title} ${r.description} ${r.themeLabel}`).includes(term)),
  );
  const favoriteReports = reports.filter((r) => favorites.has(r.key));
  const themes = THEME_ORDER.filter((t) => visible.some((r) => r.theme === t));
  const ownViews = views.filter((v) => v.own);
  const sharedViews = views.filter((v) => !v.own);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <label htmlFor="rep-search" className="sr-only">
            Pesquisar relatórios
          </label>
          <Input id="rep-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pesquisar relatórios" className="pl-9" />
        </div>
        <button
          type="button"
          onClick={() => setOnlyFavorites((v) => !v)}
          aria-pressed={onlyFavorites}
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium',
            onlyFavorites ? 'border-primary bg-primary-soft text-link' : 'border-border bg-surface text-foreground hover:bg-surface-muted',
          )}
        >
          <Star className={cn('size-4', onlyFavorites && 'fill-amber-400 text-amber-500')} aria-hidden /> Favoritos ({favoriteReports.length})
        </button>
      </div>

      {(ownViews.length > 0 || sharedViews.length > 0) && !onlyFavorites && !term && (
        <section aria-labelledby="views-title" className="space-y-2">
          <h2 id="views-title" className="text-sm font-semibold tracking-wide text-muted uppercase">
            As minhas vistas
          </h2>
          <div className="flex flex-wrap gap-2">
            {[...ownViews, ...sharedViews].map((v) => (
              <Link
                key={v.id}
                href={`${ROUTES.reports}/${v.reportKey}?view=${v.id}`}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm shadow-sm hover:border-primary hover:bg-primary-soft"
              >
                <Bookmark className="size-4 text-link" aria-hidden />
                <span className="font-medium">{v.name}</span>
                <span className="text-xs text-muted">{v.reportTitle}</span>
                {!v.own && <Badge tone="info">{v.ownerName}</Badge>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {themes.length === 0 && <EmptyState title="Nenhum relatório encontrado" description="Altere a pesquisa ou remova o filtro de favoritos." />}

      {themes.map((theme) => {
        const items = visible.filter((r) => r.theme === theme);
        return (
          <section key={theme} aria-labelledby={`theme-${theme}`} className="space-y-3">
            <h2 id={`theme-${theme}`} className="text-sm font-semibold tracking-wide text-muted uppercase">
              {items[0]?.themeLabel}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((r) => (
                <Card key={r.key} className="relative flex flex-col p-4 transition-colors hover:border-primary">
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-link">
                      <BarChart3 className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-foreground">
                        <Link href={`${ROUTES.reports}/${r.key}`} className="after:absolute after:inset-0 hover:text-link">
                          {r.title}
                        </Link>
                      </h3>
                      <p className="mt-1 line-clamp-3 text-sm text-muted">{r.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggle(r.key)}
                      aria-pressed={favorites.has(r.key)}
                      aria-label={favorites.has(r.key) ? `Remover ${r.title} dos favoritos` : `Marcar ${r.title} como favorito`}
                      className="relative z-10 rounded-md p-1 text-muted hover:bg-surface-muted hover:text-foreground"
                    >
                      <Star className={cn('size-4', favorites.has(r.key) && 'fill-amber-400 text-amber-500')} aria-hidden />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
