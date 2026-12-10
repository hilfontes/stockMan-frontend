import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import type { Category } from '../types';
import { CategoryAvatar } from './CategoryAvatar';

interface CategoryStripProps {
  categories: Category[];
  activeId?: string;
  /** Constrói o link de filtro (mantém os restantes parâmetros da página). */
  hrefFor: (categoryId: string | null) => string;
}

/** "Navegar por Categoria" — faixa de círculos com imagem (UC-S04 / imagem "Menus e Layout"). */
export function CategoryStrip({ categories, activeId, hrefFor }: CategoryStripProps) {
  const topLevel = categories.filter((c) => !c.parentId && c.status === 'ACTIVE');
  if (!topLevel.length) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Navegar por Categoria</CardTitle>
        <div className="flex items-center gap-3 text-sm">
          {activeId && (
            <Link href={hrefFor(null)} className="text-muted hover:text-foreground">
              Limpar filtro
            </Link>
          )}
          <Link href={ROUTES.categories} className="inline-flex items-center gap-1 font-medium text-link hover:underline">
            Todas as categorias <ChevronRight className="size-4" aria-hidden />
          </Link>
        </div>
      </CardHeader>
      <ul className="scrollbar-none flex gap-5 overflow-x-auto px-5 pt-4 pb-5">
        {topLevel.map((category) => {
          const active = category.id === activeId;
          return (
            <li key={category.id} className="shrink-0">
              <Link
                href={hrefFor(active ? null : category.id)}
                aria-current={active ? 'true' : undefined}
                className="group flex w-20 flex-col items-center gap-2 text-center"
              >
                <span
                  className={cn(
                    'rounded-full p-0.5 ring-2 ring-transparent transition group-hover:ring-border',
                    active && 'ring-primary group-hover:ring-primary',
                  )}
                >
                  <CategoryAvatar category={category} size={64} />
                </span>
                <span className={cn('line-clamp-2 text-xs font-medium', active ? 'text-link' : 'text-foreground')}>
                  {category.name}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
