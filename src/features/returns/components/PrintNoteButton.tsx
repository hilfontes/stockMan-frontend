'use client';

import { Printer } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { recordReturnNotePrint } from '../actions/return-actions';

/** Regista a impressão (Original / 2.ª via) e abre o diálogo de impressão do browser. */
export function PrintNoteButton({ returnId }: { returnId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await recordReturnNotePrint(returnId);
          window.print();
          router.refresh();
        })
      }
    >
      <Printer aria-hidden /> Imprimir
    </Button>
  );
}
