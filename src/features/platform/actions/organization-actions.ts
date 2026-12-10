'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { type ActionState, fieldErrorsFromZod, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import { formDataToObject } from '@/lib/form-data';

const text = (max: number) => z.string().trim().max(max).optional();

const createSchema = z.object({
  code: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9-]{1,9}$/, '2 a 10 letras, números ou "-"').transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(150),
  nif: text(30),
  country: text(80),
  email: z.email('Email inválido').optional(),
  phone: text(30),
  currency: z.string().trim().length(3).optional(),
  founderName: z.string().trim().min(2, 'Indique o nome do Super Admin'),
  founderEmail: z.email('Email inválido'),
  seedDefaults: z.boolean(),
  requireTwoFactor: z.boolean(),
});

const superAdminSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(2, 'Indique o nome'),
  email: z.email('Email inválido'),
  reason: z.string().trim().min(5, 'Indique o motivo (mín. 5 caracteres)').max(500),
});

const statusSchema = z.object({
  id: z.uuid(),
  status: z.enum(['ACTIVE', 'INACTIVE']),
  reason: z.string().trim().min(5, 'Indique o motivo (mín. 5 caracteres)').max(500),
  confirmationName: z.string().trim().optional(),
});

function invalid(issues: { path: PropertyKey[]; message: string }[]) {
  return { ok: false as const, error: 'Verifique os campos assinalados', fieldErrors: fieldErrorsFromZod(issues) };
}

/** UC-S15 — Criar Organização + primeiro Super Admin de UN (devolve o link de ativação). */
export async function createOrganization(_previous: ActionState<string>, formData: FormData): Promise<ActionState<string>> {
  const parsed = createSchema.safeParse(formDataToObject(formData, { booleans: ['seedDefaults', 'requireTwoFactor'] }));
  if (!parsed.success) return invalid(parsed.error.issues);
  const { founderName, founderEmail, ...organization } = parsed.data;
  try {
    const result = await api.post<{ founderActivationUrl: string }>('/platform/organizations', {
      ...organization,
      founder: { name: founderName, email: founderEmail },
    });
    revalidatePath(ROUTES.platform.organizations);
    return { ok: true, data: result.founderActivationUrl, message: 'Organização criada' };
  } catch (error) {
    return toActionError(error);
  }
}

/** UC-S15 — Novo Super Admin de UN (recuperação de acesso). */
export async function addSuperAdmin(_previous: ActionState<string>, formData: FormData): Promise<ActionState<string>> {
  const parsed = superAdminSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...body } = parsed.data;
  try {
    const user = await api.post<{ activationUrl?: string }>(`/platform/organizations/${id}/super-admins`, body);
    revalidatePath(ROUTES.platform.organizations);
    return { ok: true, data: user.activationUrl, message: 'Super Admin de UN criado' };
  } catch (error) {
    return toActionError(error);
  }
}

/** UC-S15 — Desativar (com confirmação do nome) / reativar Organização. */
export async function changeOrganizationStatus(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = statusSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...body } = parsed.data;
  try {
    await api.patch(`/platform/organizations/${id}/status`, body);
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath(ROUTES.platform.organizations);
  return { ok: true, message: body.status === 'ACTIVE' ? 'Organização reativada' : 'Organização desativada' };
}
