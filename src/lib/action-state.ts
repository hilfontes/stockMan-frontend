import { unstable_rethrow } from 'next/navigation';
import { isApiError } from '@/lib/api/errors';

/** Resultado de uma Server Action — nunca lança exceções para o cliente. */
export type ActionState<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> }
  | null;

export function fieldErrorsFromZod(issues: { path: PropertyKey[]; message: string }[]): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join('.') || 'form';
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

/** Converte erros da API em estado de formulário; deixa passar redirect()/notFound(). */
export function toActionError(error: unknown): ActionState<never> {
  unstable_rethrow(error);
  if (isApiError(error)) {
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
  }
  console.error('[action] erro inesperado', error);
  return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' };
}
