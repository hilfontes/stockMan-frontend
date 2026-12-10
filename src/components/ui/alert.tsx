import { CircleAlert, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface AlertProps {
  tone?: 'error' | 'info' | 'success';
  className?: string;
  children: ReactNode;
}

export function Alert({ tone = 'info', className, children }: AlertProps) {
  const Icon = tone === 'error' ? CircleAlert : Info;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-lg border px-3 py-2 text-sm',
        tone === 'error' && 'border-status-out/30 bg-status-out-soft text-status-out',
        tone === 'info' && 'border-primary/20 bg-primary-soft text-link',
        tone === 'success' && 'border-status-ok/30 bg-status-ok-soft text-status-ok',
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}
