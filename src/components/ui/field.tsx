import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string[] | undefined;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

/** Rótulo + controlo + mensagem de erro/ajuda (acessível). */
export function Field({ label, htmlFor, error, hint, required, className, children }: FieldProps) {
  const message = error?.[0];
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label}
        {required && <span className="ml-0.5 text-status-out">*</span>}
      </label>
      {children}
      {message ? (
        <p id={`${htmlFor}-error`} className="text-xs text-status-out" role="alert">
          {message}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
