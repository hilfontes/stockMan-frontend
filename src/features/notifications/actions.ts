'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { ROUTES } from '@/constants/routes';
import { type ActionState, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import type { NotificationPreferences } from './types';

const idSchema = z.uuid();

export async function markNotificationRead(id: string): Promise<ActionState> {
  if (!idSchema.safeParse(id).success) return { ok: false, error: 'Notificação inválida' };
  try {
    await api.post(`/notifications/${id}/read`);
    revalidatePath(ROUTES.notifications);
    return { ok: true };
  } catch (error) {
    return toActionError(error);
  }
}

export async function markAllNotificationsRead(): Promise<ActionState<{ updated: number }>> {
  try {
    const data = await api.post<{ updated: number }>('/notifications/read-all');
    revalidatePath(ROUTES.notifications);
    return { ok: true, data, message: data.updated ? 'Todas as notificações foram marcadas como lidas' : 'Não havia notificações por ler' };
  } catch (error) {
    return toActionError(error);
  }
}

const preferencesSchema = z.object({
  emailNotifications: z.boolean(),
  types: z.record(z.string().regex(/^[A-Z_]{3,60}$/), z.boolean()),
});

export async function saveNotificationPreferences(input: z.infer<typeof preferencesSchema>): Promise<ActionState<NotificationPreferences>> {
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Preferências inválidas' };
  try {
    const data = await api.put<NotificationPreferences>('/notifications/preferences', parsed.data);
    revalidatePath(`${ROUTES.profile}/notificacoes`);
    return { ok: true, data, message: 'Preferências guardadas' };
  } catch (error) {
    return toActionError(error);
  }
}

export async function resendEmail(id: string): Promise<ActionState> {
  if (!idSchema.safeParse(id).success) return { ok: false, error: 'Email inválido' };
  try {
    await api.post(`/platform/emails/${id}/resend`);
    revalidatePath(ROUTES.platform.emails);
    return { ok: true, message: 'Email colocado de novo na fila de envio' };
  } catch (error) {
    return toActionError(error);
  }
}
