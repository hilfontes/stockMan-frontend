'use server';

import { revalidatePath } from 'next/cache';
import { type ActionState, toActionError } from '@/lib/action-state';
import { api } from '@/lib/api/client';
import type { AuditVerification } from '../types';

/** UC-A05 — Verificar a integridade da trilha de auditoria (sela o pendente e recalcula a cadeia). */
export async function verifyAuditChain(): Promise<ActionState<AuditVerification>> {
  try {
    const data = await api.post<AuditVerification>('/audit/verify');
    revalidatePath('/admin/auditoria');
    revalidatePath('/plataforma/auditoria');
    return { ok: true, data };
  } catch (error) {
    return toActionError(error);
  }
}
