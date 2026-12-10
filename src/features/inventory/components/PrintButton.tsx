'use client';

import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Abre o diálogo de impressão do browser (guardar como PDF). */
export function PrintButton() {
  return (
    <Button onClick={() => window.print()}>
      <Printer aria-hidden /> Imprimir
    </Button>
  );
}
