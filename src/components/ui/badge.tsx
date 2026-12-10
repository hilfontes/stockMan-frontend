import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', {
  variants: {
    tone: {
      ok: 'bg-status-ok-soft text-status-ok',
      low: 'bg-status-low-soft text-status-low',
      out: 'bg-status-out-soft text-status-out',
      excess: 'bg-status-excess-soft text-status-excess',
      expiring: 'bg-status-expiring-soft text-status-expiring',
      watch: 'bg-status-watch-soft text-status-watch',
      info: 'bg-primary-soft text-link',
      neutral: 'bg-surface-muted text-muted',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  /** Mostra o ponto colorido à esquerda ("● Stock Baixo"). */
  dot?: boolean;
}

export function Badge({ className, tone, dot, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
