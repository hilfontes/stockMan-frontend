'use client';

import { Copy, Download } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

/** Códigos de recuperação (uso único) — mostrados uma única vez (UC-A01). */
export function RecoveryCodes({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState(false);
  const text = `Códigos de recuperação StockMan (cada código só pode ser usado uma vez)\n\n${codes.join('\n')}\n`;

  return (
    <div className="space-y-3">
      <Alert tone="info">
        Guarde estes códigos num local seguro. Cada código permite entrar uma vez se perder o acesso à aplicação autenticadora. Não
        voltarão a ser mostrados.
      </Alert>
      <ol className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-muted/60 p-3 font-mono text-sm" aria-label="Códigos de recuperação">
        {codes.map((code) => (
          <li key={code} className="text-center tracking-wider">
            {code}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          }}
        >
          <Copy aria-hidden /> {copied ? 'Copiados' : 'Copiar'}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = 'stockman-codigos-recuperacao.txt';
            link.click();
            URL.revokeObjectURL(url);
          }}
        >
          <Download aria-hidden /> Descarregar
        </Button>
      </div>
    </div>
  );
}
