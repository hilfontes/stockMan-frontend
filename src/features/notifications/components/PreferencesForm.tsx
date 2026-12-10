'use client';

import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { saveNotificationPreferences } from '../actions';
import type { NotificationPreferences } from '../types';

/** UC-S11 "Preferências" — interruptor geral e email por tipo; as notificações no sistema mantêm-se. */
export function PreferencesForm({ initial }: { initial: NotificationPreferences }) {
  const [master, setMaster] = useState(initial.emailNotifications);
  const [types, setTypes] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initial.groups.flatMap((g) => g.types.map((t) => [t.type, t.email]))),
  );
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const setGroup = (keys: string[], value: boolean) => setTypes((current) => ({ ...current, ...Object.fromEntries(keys.map((k) => [k, value])) }));

  const save = () =>
    startTransition(async () => {
      const result = await saveNotificationPreferences({ emailNotifications: master, types });
      if (result?.ok) setMessage({ tone: 'success', text: result.message ?? 'Preferências guardadas' });
      else if (result) setMessage({ tone: 'error', text: result.error });
    });

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Emails de notificação</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="flex items-start justify-between gap-4">
            <span>
              <span className="block text-sm font-medium">Receber notificações por email</span>
              <span className="block text-sm text-muted">
                Enviadas para <strong className="font-medium text-foreground">{initial.email}</strong>. Desligar aqui suspende todos os emails de notificação.
              </span>
            </span>
            <Switch checked={master} onChange={setMaster} label="Receber notificações por email" />
          </label>
          <Alert tone="info">
            As notificações no sistema (sino e página Notificações) não podem ser desativadas — só os emails. Os emails de segurança
            (ativação de conta, redefinição de password) são sempre enviados.
          </Alert>
        </CardContent>
      </Card>

      {initial.groups.map((group) => {
        const keys = group.types.map((t) => t.type);
        const allOn = keys.every((k) => types[k]);
        return (
          <Card key={group.key} className={cn(!master && 'opacity-60')}>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle>{group.label}</CardTitle>
              <button
                type="button"
                className="text-xs font-medium text-link hover:underline disabled:pointer-events-none"
                onClick={() => setGroup(keys, !allOn)}
                disabled={!master}
              >
                {allOn ? 'Desativar todos' : 'Ativar todos'}
              </button>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {group.types.map((t) => (
                  <li key={t.type}>
                    <label className="flex cursor-pointer items-center justify-between gap-4 py-2.5 text-sm">
                      <span>{t.label}</span>
                      <span className="flex items-center gap-2 text-xs text-muted">
                        Email
                        <Checkbox
                          checked={master && types[t.type]}
                          disabled={!master}
                          onChange={(e) => setTypes((current) => ({ ...current, [t.type]: e.target.checked }))}
                          aria-label={`Email: ${t.label}`}
                        />
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        );
      })}

      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <div className="flex justify-end">
        <Button onClick={save} disabled={pending} aria-busy={pending}>
          {pending ? 'A guardar…' : 'Guardar preferências'}
        </Button>
      </div>
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        checked ? 'bg-primary' : 'bg-border',
      )}
    >
      <span className={cn('inline-block size-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-5' : 'translate-x-0.5')} />
    </button>
  );
}
