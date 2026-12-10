'use client';

import { Paperclip, RotateCw } from 'lucide-react';
import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatDateTime } from '@/lib/utils';
import { resendEmail } from '../actions';
import { EMAIL_STATUS } from '../labels';
import type { OutboxEmail } from '../types';

/** Emails da fila de saída — sem corpo nem anexos (podem conter links de redefinição de password). */
export function EmailOutboxTable({ items }: { items: OutboxEmail[] }) {
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const resend = (id: string) => {
    setBusyId(id);
    startTransition(async () => {
      const result = await resendEmail(id);
      if (result?.ok) setMessage({ tone: 'success', text: result.message ?? 'Reenvio pedido' });
      else if (result) setMessage({ tone: 'error', text: result.error });
      setBusyId(null);
    });
  };

  return (
    <div>
      {message && (
        <div className="px-4 pb-3">
          <Alert tone={message.tone}>{message.text}</Alert>
        </div>
      )}
      <div className="overflow-x-auto">
        <Table>
          <THead>
            <TR>
              <TH>Criado</TH>
              <TH>Destinatário</TH>
              <TH>Assunto</TH>
              <TH>Modelo</TH>
              <TH>Estado</TH>
              <TH className="text-right">Tentativas</TH>
              <TH>Enviado</TH>
              <TH className="sr-only">Ações</TH>
            </TR>
          </THead>
          <TBody>
            {items.map((m) => (
              <TR key={m.id}>
                <TD className="whitespace-nowrap text-muted">{formatDateTime(m.createdAt)}</TD>
                <TD>
                  <span className="block font-medium break-all">{m.toAddress}</span>
                  {m.organizationName && <span className="block text-xs text-muted">{m.organizationName}</span>}
                </TD>
                <TD className="max-w-xs">
                  <span className="flex items-center gap-1">
                    {m.hasAttachments && <Paperclip className="size-3.5 shrink-0 text-muted" aria-label="Com anexos" />}
                    <span className="line-clamp-2">{m.subject}</span>
                  </span>
                  {m.lastError && m.status !== 'SENT' && m.status !== 'LOGGED' && (
                    <span className="mt-0.5 block text-xs text-status-out" title={m.lastError}>
                      {m.lastError.length > 120 ? `${m.lastError.slice(0, 120)}…` : m.lastError}
                    </span>
                  )}
                </TD>
                <TD>
                  <code className="text-xs">{m.template}</code>
                </TD>
                <TD>
                  <Badge tone={EMAIL_STATUS[m.status].tone} dot>
                    {EMAIL_STATUS[m.status].label}
                  </Badge>
                </TD>
                <TD className="text-right tabular-nums">{m.attempts}</TD>
                <TD className="whitespace-nowrap text-muted">{formatDateTime(m.sentAt)}</TD>
                <TD className="text-right">
                  {m.status === 'FAILED' && (
                    <Button variant="secondary" size="sm" onClick={() => resend(m.id)} disabled={pending}>
                      <RotateCw className={busyId === m.id ? 'animate-spin' : undefined} aria-hidden /> Reenviar
                    </Button>
                  )}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </div>
    </div>
  );
}
