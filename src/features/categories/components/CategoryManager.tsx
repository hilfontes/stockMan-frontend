'use client';

import { ArrowDown, ArrowUp, MoreHorizontal, Pencil, Plus, Power } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useState, useTransition } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownMenu, MenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { ROUTES } from '@/constants/routes';
import { cn, formatNumber } from '@/lib/utils';
import { reorderCategories } from '../actions/category-actions';
import type { Category } from '../types';
import { CategoryAvatar } from './CategoryAvatar';
import { CategoryFormDialog } from './CategoryFormDialog';
import { CategoryStatusDialog } from './CategoryStatusDialog';

interface CategoryManagerProps {
  categories: Category[];
  canManage: boolean;
}

type FormState = { mode: 'create'; parentId?: string } | { mode: 'edit'; category: Category } | null;

/** UC-S04 — Gestão das categorias da Organização (2 níveis, imagem circular). */
export function CategoryManager({ categories, canManage }: CategoryManagerProps) {
  const [form, setForm] = useState<FormState>(null);
  const [statusTarget, setStatusTarget] = useState<Category | null>(null);
  const [pending, startTransition] = useTransition();
  const closeForm = useCallback(() => setForm(null), []);
  const closeStatus = useCallback(() => setStatusTarget(null), []);

  const topLevel = categories.filter((c) => !c.parentId);
  const childrenOf = (id: string) => categories.filter((c) => c.parentId === id);

  const move = (siblings: Category[], index: number, delta: -1 | 1) => {
    const ids = siblings.map((s) => s.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    startTransition(() => void reorderCategories(ids));
  };

  return (
    <>
      {canManage && (
        <div className="mb-4 flex justify-end">
          <Button onClick={() => setForm({ mode: 'create' })}>
            <Plus aria-hidden /> Nova categoria
          </Button>
        </div>
      )}

      {topLevel.length === 0 ? (
        <Card>
          <EmptyState title="Ainda não há categorias" description="Crie a primeira categoria com uma imagem para a faixa de navegação." />
        </Card>
      ) : (
        <ul className={cn('grid gap-4 sm:grid-cols-2 xl:grid-cols-3', pending && 'opacity-70')}>
          {topLevel.map((category, index) => {
            const children = childrenOf(category.id);
            const total = (category.productCount ?? 0) + children.reduce((s, c) => s + (c.productCount ?? 0), 0);
            return (
              <li key={category.id}>
                <Card className={cn('flex h-full flex-col p-5', category.status === 'INACTIVE' && 'opacity-60')}>
                  <div className="flex items-start gap-4">
                    <CategoryAvatar category={category} size={64} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate font-semibold">{category.name}</h2>
                        {category.status === 'INACTIVE' && <Badge>Inativa</Badge>}
                      </div>
                      <p className="text-xs text-muted">
                        {category.code ?? 'Sem código'} · {formatNumber(total)} produto(s)
                      </p>
                      {category.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{category.description}</p>}
                    </div>
                    {canManage && (
                      <CategoryActions
                        category={category}
                        onEdit={() => setForm({ mode: 'edit', category })}
                        onStatus={() => setStatusTarget(category)}
                        onAddChild={() => setForm({ mode: 'create', parentId: category.id })}
                        onMoveUp={index > 0 ? () => move(topLevel, index, -1) : undefined}
                        onMoveDown={index < topLevel.length - 1 ? () => move(topLevel, index, 1) : undefined}
                      />
                    )}
                  </div>

                  {children.length > 0 && (
                    <ul className="mt-4 space-y-1 border-t border-border pt-3">
                      {children.map((child, childIndex) => (
                        <li key={child.id} className={cn('flex items-center gap-2 text-sm', child.status === 'INACTIVE' && 'opacity-60')}>
                          <Link
                            href={`${ROUTES.products.list}?categoryId=${child.id}`}
                            className="min-w-0 flex-1 truncate rounded px-1 hover:bg-surface-muted"
                          >
                            {child.name}
                            <span className="ml-1 text-xs text-muted">({formatNumber(child.productCount ?? 0)})</span>
                          </Link>
                          {child.status === 'INACTIVE' && <Badge>Inativa</Badge>}
                          {canManage && (
                            <CategoryActions
                              category={child}
                              onEdit={() => setForm({ mode: 'edit', category: child })}
                              onStatus={() => setStatusTarget(child)}
                              onMoveUp={childIndex > 0 ? () => move(children, childIndex, -1) : undefined}
                              onMoveDown={childIndex < children.length - 1 ? () => move(children, childIndex, 1) : undefined}
                            />
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto pt-4">
                    <Link href={`${ROUTES.products.list}?categoryId=${category.id}`} className="text-sm font-medium text-link hover:underline">
                      Ver produtos
                    </Link>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {form && (
        <CategoryFormDialog
          open
          onClose={closeForm}
          category={form.mode === 'edit' ? form.category : undefined}
          parentId={form.mode === 'create' ? form.parentId : undefined}
          parents={topLevel.filter((c) => c.status === 'ACTIVE')}
        />
      )}
      {statusTarget && (
        <CategoryStatusDialog key={statusTarget.id} category={statusTarget} targets={categories} onClose={closeStatus} />
      )}
    </>
  );
}

interface CategoryActionsProps {
  category: Category;
  onEdit: () => void;
  onStatus: () => void;
  onAddChild?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

function CategoryActions({ category, onEdit, onStatus, onAddChild, onMoveUp, onMoveDown }: CategoryActionsProps) {
  return (
    <DropdownMenu
      trigger={({ toggle, open, id }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={id}
          aria-label={`Ações de ${category.name}`}
          className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-foreground"
        >
          <MoreHorizontal className="size-4" />
        </button>
      )}
    >
      {(close) => (
        <div onClick={close}>
          <MenuItem onClick={onEdit}>
            <Pencil /> Editar
          </MenuItem>
          {onAddChild && category.status === 'ACTIVE' && (
            <MenuItem onClick={onAddChild}>
              <Plus /> Nova subcategoria
            </MenuItem>
          )}
          {onMoveUp && (
            <MenuItem onClick={onMoveUp}>
              <ArrowUp /> Mover para cima
            </MenuItem>
          )}
          {onMoveDown && (
            <MenuItem onClick={onMoveDown}>
              <ArrowDown /> Mover para baixo
            </MenuItem>
          )}
          <MenuItem onClick={onStatus} className={category.status === 'ACTIVE' ? 'text-status-out' : undefined}>
            <Power /> {category.status === 'ACTIVE' ? 'Desativar' : 'Reativar'}
          </MenuItem>
        </div>
      )}
    </DropdownMenu>
  );
}
