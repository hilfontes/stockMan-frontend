'use client';

import { useActionState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Checkbox, Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { updatePlatformSettings } from '../actions/security-admin-actions';
import type { PlatformSettings } from '../types';

/** Definições globais de segurança (linha única PlatformSettings). */
export function PlatformSettingsForm({ settings }: { settings: PlatformSettings }) {
  const [state, formAction] = useActionState(updatePlatformSettings, null);
  const e = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Sessões</CardTitle>
            <p className="mt-1 text-sm text-muted">Tempo sem atividade até a sessão terminar automaticamente (UC-A03).</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Inatividade (min)" htmlFor="sessionIdleMinutes" required error={e?.sessionIdleMinutes} hint="Entre 5 e 480">
              <Input id="sessionIdleMinutes" name="sessionIdleMinutes" type="number" min={5} max={480} defaultValue={settings.sessionIdleMinutes} required />
            </Field>
            <Field
              label="Utilizadores em campo (min)"
              htmlFor="sessionIdleMinutesExtended"
              required
              error={e?.sessionIdleMinutesExtended}
              hint="Timeout alargado, por utilizador"
            >
              <Input
                id="sessionIdleMinutesExtended"
                name="sessionIdleMinutesExtended"
                type="number"
                min={5}
                max={720}
                defaultValue={settings.sessionIdleMinutesExtended}
                required
              />
            </Field>
            <Field label="Aviso antes de terminar (min)" htmlFor="sessionWarningMinutes" required error={e?.sessionWarningMinutes} hint="Entre 1 e 30">
              <Input id="sessionWarningMinutes" name="sessionWarningMinutes" type="number" min={1} max={30} defaultValue={settings.sessionWarningMinutes} required />
            </Field>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox name="singleSessionPerUser" defaultChecked={settings.singleSessionPerUser} className="mt-0.5" />
            <span>
              <span className="font-medium">Uma sessão por utilizador</span>
              <span className="block text-muted">Um novo login termina a sessão anterior noutro dispositivo (o utilizador é avisado).</span>
            </span>
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Bloqueio de conta</CardTitle>
            <p className="mt-1 text-sm text-muted">
              Após as tentativas falhadas consecutivas, a conta fica bloqueada até um administrador a desbloquear (UC-A04).
            </p>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Tentativas falhadas até bloquear" htmlFor="maxFailedLogins" required error={e?.maxFailedLogins} hint="Entre 3 e 20">
            <Input id="maxFailedLogins" name="maxFailedLogins" type="number" min={3} max={20} defaultValue={settings.maxFailedLogins} required />
          </Field>
          <Field
            label="Reiniciar contagem após (min)"
            htmlFor="failedLoginResetMinutes"
            required
            error={e?.failedLoginResetMinutes}
            hint="Minutos sem tentativas até a contagem voltar a zero"
          >
            <Input
              id="failedLoginResetMinutes"
              name="failedLoginResetMinutes"
              type="number"
              min={5}
              max={1440}
              defaultValue={settings.failedLoginResetMinutes}
              required
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Verificação em dois passos</CardTitle>
            <p className="mt-1 text-sm text-muted">O 2FA obrigatório de cada Organização é definido pelo respetivo Super Admin.</p>
          </div>
        </CardHeader>
        <CardContent>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox name="requireTwoFactorPlatformAdmins" defaultChecked={settings.requireTwoFactorPlatformAdmins} className="mt-0.5" />
            <span>
              <span className="font-medium">2FA obrigatório para Administradores da Plataforma</span>
              <span className="block text-muted">Quem ainda não o configurou terá de o fazer no próximo login.</span>
            </span>
          </label>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <SubmitButton pendingLabel="A guardar…">Guardar definições</SubmitButton>
      </div>
    </form>
  );
}
