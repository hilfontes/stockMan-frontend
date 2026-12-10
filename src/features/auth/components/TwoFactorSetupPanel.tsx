'use client';

/* eslint-disable @next/next/no-img-element -- QR em data URL gerado no servidor */
import { Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface TwoFactorSetupPanelProps {
  qrDataUrl: string;
  secret: string;
  accountName: string;
}

/** Código QR + chave para introdução manual (UC-A01 1.3 — configuração da aplicação autenticadora). */
export function TwoFactorSetupPanel({ qrDataUrl, secret, accountName }: TwoFactorSetupPanelProps) {
  const [copied, setCopied] = useState(false);
  const grouped = secret.replace(/(.{4})/g, '$1 ').trim();

  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
        <li>Instale uma aplicação autenticadora (Google Authenticator, Microsoft Authenticator, Authy…).</li>
        <li>Leia o código QR ou introduza a chave manualmente.</li>
        <li>Indique o código de 6 dígitos que a aplicação mostra.</li>
      </ol>
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        {/* Fundo branco também no tema noturno: os leitores de QR precisam de contraste. */}
        <img src={qrDataUrl} alt={`Código QR para configurar o StockMan (${accountName})`} width={176} height={176} className="rounded-lg border border-border bg-white p-2" />
        <div className="min-w-0 flex-1 space-y-2 text-sm">
          <p className="text-muted">Chave para introdução manual</p>
          <p className="break-all rounded-lg border border-border bg-surface-muted/60 px-3 py-2 font-mono text-sm tracking-wider">{grouped}</p>
          <p className="text-xs text-muted">
            Conta: {accountName} · Tipo: baseado no tempo (TOTP), 6 dígitos
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(secret);
              setCopied(true);
            }}
          >
            <Copy aria-hidden /> {copied ? 'Chave copiada' : 'Copiar chave'}
          </Button>
        </div>
      </div>
    </div>
  );
}
