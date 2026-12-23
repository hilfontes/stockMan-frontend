'use client';

import { useActionState, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Checkbox, Input, Select } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { ROLE_LABELS } from '@/constants/navigation';
import type { Role, SessionBusinessUnit } from '@/types/api';
import { saveUser } from '../actions/admin-actions';
import { InvitationPanel } from './InvitationPanel';
import Link from 'next/link';
import { ROUTES } from '@/constants/routes';
import { PERMISSIONS } from '../schemas/admin.schema';
import { PERMISSION_LABELS, type User } from '../types';

interface UserFormProps {
  user?: User;
  businessUnits: SessionBusinessUnit[];
  assignableRoles: Role[];
  notice?: string;
}

/** UC-S03 — Utilizador: perfil, UN, pontos de stock acessíveis e permissões adicionais. */
export function UserForm({ user, businessUnits, assignableRoles, notice }: UserFormProps) {
  const [state, formAction] = useActionState(saveUser, null);
  const [role, setRole] = useState<Role>(user?.role ?? assignableRoles[assignableRoles.length - 1] ?? 'VIEWER');
  const [businessUnitId, setBusinessUnitId] = useState(user?.businessUnitId ?? (businessUnits.length === 1 ? businessUnits[0]?.id ?? '' : ''));
  const [allPoints, setAllPoints] = useState(user?.allStockPoints ?? true);
  const e = state && !state.ok ? state.fieldErrors : undefined;
  const unit = businessUnits.find((u) => u.id === businessUnitId);
  const isSuperAdmin = role === 'SUPER_ADMIN';

  if (!user && state?.ok && state.data) {
    return (
      <Card>
        <CardContent className="space-y-4">
          <Alert tone="success">Utilizador criado. O convite de ativação foi enviado por email (válido 72 horas); se não chegar, partilhe este link.</Alert>
          <InvitationPanel userId={state.data.id} initialUrl={state.data.activationUrl} />
          <Link href={`${ROUTES.users}/${state.data.id}`} className="text-sm font-medium text-link hover:underline">
            Ver utilizador
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {notice && !state && <Alert tone="success">{notice}</Alert>}
      {state && <Alert tone={state.ok ? 'success' : 'error'}>{state.ok ? state.message : state.error}</Alert>}
      {user && <input type="hidden" name="id" value={user.id} />}

      <Card>
        <CardHeader>
          <CardTitle>Dados pessoais</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Nome" htmlFor="name" required error={e?.name}>
            <Input id="name" name="name" defaultValue={user?.name} required maxLength={150} />
          </Field>
          <Field label="Email" htmlFor="email" required={!user} error={e?.email} hint={user ? 'O email não pode ser alterado' : 'Será enviado um convite de ativação'}>
            <Input id="email" name={user ? undefined : 'email'} type="email" defaultValue={user?.email} readOnly={!!user} required={!user} />
          </Field>
          <Field label="Telefone" htmlFor="phone" error={e?.phone}>
            <Input id="phone" name="phone" type="tel" defaultValue={user?.phone ?? ''} maxLength={30} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Perfil e âmbito</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Perfil" htmlFor="role" required error={e?.role}>
            <Select id="role" name="role" value={role} onChange={(ev) => setRole(ev.target.value as Role)}>
              {assignableRoles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </Select>
          </Field>
          {!isSuperAdmin && (
            <Field label="Unidade de Negócio" htmlFor="businessUnitId" required error={e?.businessUnitId}>
              <Select id="businessUnitId" name="businessUnitId" value={businessUnitId} onChange={(ev) => setBusinessUnitId(ev.target.value)} required>
                <option value="" disabled>
                  Escolha a UN
                </option>
                {businessUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {isSuperAdmin ? (
            <p className="text-sm text-muted md:col-span-2">O Super Admin de UN tem acesso a todas as UN e pontos de stock da Organização.</p>
          ) : (
            <div className="space-y-2 md:col-span-2">
              <label className="flex items-center gap-2 text-sm font-medium">
                <Checkbox name="allStockPoints" checked={allPoints} onChange={(ev) => setAllPoints(ev.target.checked)} />
                Todos os pontos de stock da UN
              </label>
              {!allPoints && (
                <fieldset className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-2">
                  <legend className="px-1 text-xs text-muted">Pontos de stock acessíveis</legend>
                  {(unit?.stockPoints ?? []).map((p) => (
                    <label key={p.id} className="flex items-center gap-2 text-sm">
                      <Checkbox name="stockPointIds" value={p.id} defaultChecked={user?.stockPointIds.includes(p.id)} />
                      {p.name} <span className="text-xs text-muted">{p.code}</span>
                    </label>
                  ))}
                  {!unit && <p className="text-sm text-muted">Escolha primeiro a UN.</p>}
                </fieldset>
              )}
              {e?.stockPointIds && <p className="text-xs text-status-out">{e.stockPointIds[0]}</p>}
            </div>
          )}
          {isSuperAdmin && <input type="hidden" name="allStockPoints" value="true" />}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Permissões adicionais</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-3">
          {PERMISSIONS.filter((p) => (p !== 'VIEW_ALL_BUSINESS_UNITS' || role === 'VIEWER') && (p !== 'SELL' || (role !== 'VIEWER' && !isSuperAdmin))).map((p) => (
            <label key={p} className="flex items-center gap-2 text-sm">
              <Checkbox name="permissions" value={p} defaultChecked={user?.permissions.includes(p)} />
              {PERMISSION_LABELS[p]}
            </label>
          ))}
          {e?.permissions && <p className="text-xs text-status-out">{e.permissions[0]}</p>}
          {role !== 'VIEWER' && (
            <p className="text-xs text-muted sm:col-span-3">
              <span className="font-medium">Vender e faturar</span>: registar vendas e emitir as faturas nos pontos de stock deste utilizador que estão marcados para vender.
              {isSuperAdmin ? ' O Super Admin pode sempre vender.' : ''}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sessão</CardTitle>
        </CardHeader>
        <CardContent>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox name="extendedSessionTimeout" defaultChecked={user?.extendedSessionTimeout ?? false} className="mt-0.5" />
            <span>
              <span className="font-medium">Utilizador em campo (timeout alargado)</span>
              <span className="block text-muted">A sessão aguenta mais tempo sem atividade (ex.: inventários no armazém, ligação intermitente).</span>
            </span>
          </label>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <SubmitButton>{user ? 'Guardar alterações' : 'Criar e convidar'}</SubmitButton>
      </div>
    </form>
  );
}
