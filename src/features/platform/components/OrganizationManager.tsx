'use client';

import { MoreHorizontal, Plus, Power, ShieldCheck, UserPlus } from 'lucide-react';
import { useActionState, useCallback, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { DropdownMenu, MenuItem } from '@/components/ui/dropdown-menu';
import { Field } from '@/components/ui/field';
import { Checkbox, Input, Textarea } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { formatDate, formatNumber } from '@/lib/utils';
import { addSuperAdmin, changeOrganizationStatus, createOrganization } from '../actions/organization-actions';
import { OrganizationTwoFactorToggle } from '@/features/security/components/OrganizationTwoFactorToggle';
import type { OrganizationRow } from '../types';
import { ActivationLink } from './ActivationLink';

type DialogState =
  | { kind: 'create' }
  | { kind: 'status'; org: OrganizationRow }
  | { kind: 'admin'; org: OrganizationRow }
  | { kind: 'twoFactor'; org: OrganizationRow }
  | null;

/** UC-S15 — Organizações (o Administrador da Plataforma não vê dados operacionais). */
export function OrganizationManager({ organizations }: { organizations: OrganizationRow[] }) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const close = useCallback(() => setDialog(null), []);

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setDialog({ kind: 'create' })}>
          <Plus aria-hidden /> Nova Organização
        </Button>
      </div>
      <Table>
        <THead>
          <tr>
            <TH>Organização</TH>
            <TH>Super Admins de UN</TH>
            <TH className="text-right">UN</TH>
            <TH className="text-right">Pontos</TH>
            <TH className="text-right">Utilizadores</TH>
            <TH>Criada</TH>
            <TH>Estado</TH>
            <TH className="w-12" />
          </tr>
        </THead>
        <TBody>
          {organizations.map((org) => (
            <TR key={org.id}>
              <TD>
                <p className="font-medium">{org.name}</p>
                <p className="font-mono text-xs text-muted">
                  {org.code}
                  {org.nif && ` · NIF ${org.nif}`}
                </p>
                {org.requireTwoFactor && (
                  <Badge tone="info" className="mt-1">
                    2FA obrigatório
                  </Badge>
                )}
              </TD>
              <TD>
                <ul className="space-y-0.5 text-xs">
                  {org.superAdmins.map((a) => (
                    <li key={a.id}>
                      {a.name} <span className="text-muted">({a.email})</span>
                      {a.status !== 'ACTIVE' && <Badge className="ml-1">{a.status === 'PENDING_ACTIVATION' ? 'Por ativar' : 'Inativo'}</Badge>}
                      {a.lockedAt && (
                        <Badge tone="out" className="ml-1">
                          Bloqueado
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </TD>
              <TD className="text-right tabular-nums">{formatNumber(org.businessUnitCount)}</TD>
              <TD className="text-right tabular-nums">{formatNumber(org.stockPointCount)}</TD>
              <TD className="text-right tabular-nums">{formatNumber(org.userCount)}</TD>
              <TD className="text-muted">{formatDate(org.createdAt)}</TD>
              <TD>{org.status === 'ACTIVE' ? <Badge tone="ok" dot>Ativa</Badge> : <Badge dot>Inativa</Badge>}</TD>
              <TD>
                <DropdownMenu
                  trigger={({ toggle, open, id }) => (
                    <button type="button" onClick={toggle} aria-expanded={open} aria-controls={id} aria-label={`Ações de ${org.name}`} className="rounded-md p-1.5 text-muted hover:bg-surface-muted">
                      <MoreHorizontal className="size-4" />
                    </button>
                  )}
                >
                  {(closeMenu) => (
                    <div onClick={closeMenu}>
                      <MenuItem onClick={() => setDialog({ kind: 'admin', org })}>
                        <UserPlus /> Novo Super Admin de UN
                      </MenuItem>
                      <MenuItem onClick={() => setDialog({ kind: 'twoFactor', org })}>
                        <ShieldCheck /> Verificação em dois passos
                      </MenuItem>
                      <MenuItem onClick={() => setDialog({ kind: 'status', org })} className={org.status === 'ACTIVE' ? 'text-status-out' : undefined}>
                        <Power /> {org.status === 'ACTIVE' ? 'Desativar' : 'Reativar'}
                      </MenuItem>
                    </div>
                  )}
                </DropdownMenu>
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>

      {dialog?.kind === 'create' && <CreateOrganizationDialog onClose={close} />}
      {dialog?.kind === 'admin' && <SuperAdminDialog org={dialog.org} onClose={close} />}
      {dialog?.kind === 'status' && <StatusDialog org={dialog.org} onClose={close} />}
      {dialog?.kind === 'twoFactor' && (
        <Dialog open onClose={close} title="Verificação em dois passos" description={dialog.org.name}>
          <OrganizationTwoFactorToggle organizationId={dialog.org.id} required={(organizations.find((o) => o.id === dialog.org.id) ?? dialog.org).requireTwoFactor ?? false} />
        </Dialog>
      )}
    </>
  );
}

function CreateOrganizationDialog({ onClose }: { onClose: () => void }) {
  const [state, action] = useActionState(createOrganization, null);
  const e = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <Dialog open onClose={onClose} title="Nova Organização" description="Cria a Organização e o primeiro Super Admin de UN, com catálogo totalmente separado.">
      {state?.ok ? (
        <div className="space-y-4">
          <Alert tone="success">Organização criada. O convite de ativação foi enviado por email ao Super Admin de UN (válido 72 horas); se não chegar, partilhe este link:</Alert>
          {state.data && <ActivationLink url={state.data} />}
          <div className="flex justify-end">
            <Button onClick={onClose}>Concluir</Button>
          </div>
        </div>
      ) : (
        <form action={action} className="space-y-4">
          {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Código" htmlFor="code" required error={e?.code}>
              <Input id="code" name="code" required maxLength={10} className="uppercase" />
            </Field>
            <Field label="Nome" htmlFor="name" required error={e?.name}>
              <Input id="name" name="name" required maxLength={150} />
            </Field>
            <Field label="NIF" htmlFor="nif" error={e?.nif}>
              <Input id="nif" name="nif" maxLength={30} />
            </Field>
            <Field label="País" htmlFor="country" error={e?.country}>
              <Input id="country" name="country" defaultValue="Angola" maxLength={80} />
            </Field>
            <Field label="Email" htmlFor="email" error={e?.email}>
              <Input id="email" name="email" type="email" />
            </Field>
            <Field label="Moeda" htmlFor="currency" error={e?.currency}>
              <Input id="currency" name="currency" defaultValue="AOA" maxLength={3} className="uppercase" />
            </Field>
          </div>
          <fieldset className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2">
            <legend className="px-1 text-sm font-medium">Primeiro Super Admin de UN</legend>
            <Field label="Nome" htmlFor="founderName" required error={e?.founderName}>
              <Input id="founderName" name="founderName" required />
            </Field>
            <Field label="Email" htmlFor="founderEmail" required error={e?.founderEmail}>
              <Input id="founderEmail" name="founderEmail" type="email" required />
            </Field>
          </fieldset>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox name="seedDefaults" defaultChecked /> Copiar modelo base (unidades de medida)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox name="requireTwoFactor" /> Verificação em dois passos (2FA) obrigatória para todos os utilizadores
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <SubmitButton>Criar Organização</SubmitButton>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function SuperAdminDialog({ org, onClose }: { org: OrganizationRow; onClose: () => void }) {
  const [state, action] = useActionState(addSuperAdmin, null);
  const e = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <Dialog open onClose={onClose} title="Novo Super Admin de UN" description={`${org.name} — por exemplo, para recuperar o acesso.`}>
      {state?.ok ? (
        <div className="space-y-4">
          <Alert tone="success">Super Admin criado. O convite foi enviado por email; link de ativação:</Alert>
          {state.data && <ActivationLink url={state.data} />}
          <div className="flex justify-end">
            <Button onClick={onClose}>Concluir</Button>
          </div>
        </div>
      ) : (
        <form action={action} className="space-y-4">
          {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
          <input type="hidden" name="id" value={org.id} />
          <Field label="Nome" htmlFor="sa-name" required error={e?.name}>
            <Input id="sa-name" name="name" required />
          </Field>
          <Field label="Email" htmlFor="sa-email" required error={e?.email}>
            <Input id="sa-email" name="email" type="email" required />
          </Field>
          <Field label="Motivo" htmlFor="sa-reason" required error={e?.reason} hint="Fica registado na auditoria da plataforma">
            <Textarea id="sa-reason" name="reason" required minLength={5} maxLength={500} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <SubmitButton>Criar Super Admin</SubmitButton>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function StatusDialog({ org, onClose }: { org: OrganizationRow; onClose: () => void }) {
  const [state, action] = useActionState(changeOrganizationStatus, null);
  const deactivating = org.status === 'ACTIVE';
  const e = state && !state.ok ? state.fieldErrors : undefined;
  if (state?.ok) {
    return (
      <Dialog open onClose={onClose} title={state.message ?? 'Concluído'}>
        <div className="flex justify-end">
          <Button onClick={onClose}>Fechar</Button>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title={deactivating ? `Desativar ${org.name}` : `Reativar ${org.name}`}
      description={deactivating ? 'Todos os utilizadores da Organização deixam de conseguir entrar. Os dados são mantidos.' : undefined}
    >
      <form action={action} className="space-y-4">
        {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
        <input type="hidden" name="id" value={org.id} />
        <input type="hidden" name="status" value={deactivating ? 'INACTIVE' : 'ACTIVE'} />
        <Field label="Motivo" htmlFor="st-reason" required error={e?.reason}>
          <Textarea id="st-reason" name="reason" required minLength={5} maxLength={500} />
        </Field>
        {deactivating && (
          <Field label={`Escreva "${org.name}" para confirmar`} htmlFor="confirmationName" required error={e?.confirmationName}>
            <Input id="confirmationName" name="confirmationName" required autoComplete="off" />
          </Field>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <SubmitButton variant={deactivating ? 'danger' : 'primary'}>{deactivating ? 'Desativar' : 'Reativar'}</SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
