'use client';

import { Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function ActivationLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <label htmlFor="activation-link" className="sr-only">
        Link de ativação
      </label>
      <Input id="activation-link" readOnly value={url} className="font-mono text-xs" />
      <Button
        variant="secondary"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        }}
      >
        <Copy aria-hidden /> {copied ? 'Copiado' : 'Copiar'}
      </Button>
    </div>
  );
}
