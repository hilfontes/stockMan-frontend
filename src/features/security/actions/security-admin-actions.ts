'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { formDataToObject } from '@/lib/form-data';
import { reasonSchema } from '@/features/auth/schemas/auth.schema';

const ADMIN_PATHS = [ROUTES.sessions, ROUTES.platform.sessions, ROUTES.users, ROUTES.platform.organizations];

function revalidateAdmin(extra?: string) {
  for (const path of ADMIN_PATHS) revalidatePath(path);
  if (extra) revalidatePath(extra);
}

const targetSchema = z.object({ id: z.uuid(), reason: reasonSchema });

function invalid(issues: { path: PropertyKey[]; message: string }[]): ActionState<never> {
  return { ok: false, error: 'Verifique os campos assinalados', fieldErrors: fieldErrorsFromZod(issues) };
}

/** UC-A03 4.1.2 — logout forçado de uma sessão. */
export async function forceEndSession(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = targetSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    await api.post(`/sessions/${parsed.data.id}/end`, { reason: parsed.data.reason });
  } catch (error) {
    return toActionError(error);
  }
  revalidateAdmin();
  return { ok: true, message: 'Sessão terminada. O utilizador foi notificado por email.' };
}

/** UC-A03 4.1.3 — logout forçado de todas as sessões de um utilizador. */
export async function forceEndUserSessions(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = targetSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalid(parsed.error.issues);
  let ended = 0;
  try {
    ended = (await api.post<{ ended: number }>(`/sessions/users/${parsed.data.id}/end`, { reason: parsed.data.reason })).ended;
  } catch (error) {
    return toActionError(error);
  }
  revalidateAdmin(`${ROUTES.users}/${parsed.data.id}`);
  return { ok: true, message: `${ended} sessão(ões) terminada(s).` };
}

/** UC-A04 — desbloquear conta (motivo obrigatório; a API recusa a própria conta). */
export async function unlockUser(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = targetSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    await api.post(`/security/users/${parsed.data.id}/unlock`, { reason: parsed.data.reason });
  } catch (error) {
    return toActionError(error);
  }
  revalidateAdmin(`${ROUTES.users}/${parsed.data.id}`);
  return { ok: true, message: 'Conta desbloqueada. O utilizador foi notificado por email.' };
}

/** UC-A01 — repor a verificação em dois passos (perda do telemóvel). */
export async function resetUserTwoFactor(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = targetSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    await api.post(`/security/users/${parsed.data.id}/2fa/reset`, { reason: parsed.data.reason });
  } catch (error) {
    return toActionError(error);
  }
  revalidateAdmin(`${ROUTES.users}/${parsed.data.id}`);
  return { ok: true, message: 'Verificação em dois passos reposta. O utilizador foi notificado por email.' };
}

const int = (min: number, max: number) =>
  z.coerce.number({ error: 'Indique um número' }).int('Número inteiro').min(min, `Entre ${min} e ${max}`).max(max, `Entre ${min} e ${max}`);

const settingsSchema = z
  .object({
    sessionIdleMinutes: int(5, 480),
    sessionIdleMinutesExtended: int(5, 720),
    sessionWarningMinutes: int(1, 30),
    singleSessionPerUser: z.boolean(),
    maxFailedLogins: int(3, 20),
    failedLoginResetMinutes: int(5, 1440),
    requireTwoFactorPlatformAdmins: z.boolean(),
  })
  .refine((s) => s.sessionWarningMinutes < s.sessionIdleMinutes, { path: ['sessionWarningMinutes'], message: 'Tem de ser inferior ao tempo de inatividade' })
  .refine((s) => s.sessionIdleMinutesExtended >= s.sessionIdleMinutes, { path: ['sessionIdleMinutesExtended'], message: 'Não pode ser inferior ao timeout padrão' });

/** Definições globais de segurança (Administrador da Plataforma) — auditadas. */
export async function updatePlatformSettings(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = settingsSchema.safeParse(
    formDataToObject(formData, { booleans: ['singleSessionPerUser', 'requireTwoFactorPlatformAdmins'] }),
  );
  if (!parsed.success) return invalid(parsed.error.issues);
  try {
    await api.patch('/platform/settings', parsed.data);
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.platform.settings);
  return { ok: true, message: 'Definições guardadas' };
}

/** UC-A01 — "2FA obrigatório" na Organização (Super Admin, ou Administrador da Plataforma por Organização). */
export async function setOrganizationTwoFactor(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const requireTwoFactor = formData.get('requireTwoFactor') === 'true';
  const id = z.uuid().safeParse(formData.get('id'));
  try {
    if (id.success) await api.patch(`/platform/organizations/${id.data}`, { requireTwoFactor });
    else await api.patch('/organization', { requireTwoFactor });
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.settings);
  revalidatePath(ROUTES.platform.organizations);
  return {
    ok: true,
    message: requireTwoFactor
      ? '2FA obrigatório ativado: no próximo login, cada utilizador terá de configurar a aplicação autenticadora.'
      : '2FA deixou de ser obrigatório. Quem o ativou voluntariamente continua a usá-lo.',
  };
}
