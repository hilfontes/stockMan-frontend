'use client';

import { Printer } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { runTransferCommand } from '../actions/transfer-actions';

/** Regista a impressão (1ª via / 2ª via) e abre o diálogo de impressão do browser. */
export function PrintGuideButton({ transferId }: { transferId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await runTransferCommand(transferId, 'guide-prints');
          window.print();
          router.refresh();
        })
      }
    >
      <Printer aria-hidden /> Imprimir
    </Button>
  );
}
