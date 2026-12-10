'use client';

import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { cn } from '@/lib/utils';

/** UC-S07 RNF 1 — "Atualizado às HH:MM" com botão de atualizar. */
export function RefreshButton({ generatedAt }: { generatedAt: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const time = new Intl.DateTimeFormat('pt-PT', { hour: '2-digit', minute: '2-digit' }).format(new Date(generatedAt));
  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-foreground"
    >
      <RefreshCw className={cn('size-3.5', pending && 'animate-spin')} aria-hidden />
      Atualizado às {time}
    </button>
  );
}
