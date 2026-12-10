import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { ROUTES } from '@/constants/routes';
import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm';
import type { ResetTokenStatus } from '@/features/auth/types';
import { apiRequest } from '@/lib/api/client';

export const metadata: Metadata = { title: 'Redefinir password' };

const MESSAGES: Record<Exclude<ResetTokenStatus, 'VALID'>, string> = {
  EXPIRED: 'Este link expirou. Por favor, solicite um novo reset de password.',
  USED: 'Este link já foi utilizado. Se não foi você, contacte o administrador.',
  INVALID: 'Este link de redefinição é inválido. Solicite um novo reset de password.',
};

interface Props {
  searchParams: Promise<{ token?: string }>;
}

/** UC-A02 6–8 — o link é validado ao abrir (expirado, já usado ou inválido). */
export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams;
  let status: ResetTokenStatus = 'INVALID';
  let expiresAt: string | null = null;
  let unavailable = false;
  if (token && token.length >= 10 && token.length <= 200) {
    try {
      const result = await apiRequest<{ status: ResetTokenStatus; expiresAt: string | null }>('/auth/password/reset/validate', {
        method: 'POST',
        body: { token },
        authenticated: false,
      });
      status = result.status;
      expiresAt = result.expiresAt;
    } catch {
      unavailable = true;
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Definir nova password</h1>
        <p className="text-sm text-muted">Depois de guardar, todas as sessões abertas são terminadas e recebe um email de confirmação.</p>
      </div>
      {unavailable ? (
        <Alert tone="error">Não foi possível validar o link. Tente novamente dentro de momentos.</Alert>
      ) : status === 'VALID' && token && expiresAt ? (
        <ResetPasswordForm token={token} expiresAt={expiresAt} />
      ) : (
        <div className="space-y-4">
          <Alert tone="error">{MESSAGES[status as Exclude<ResetTokenStatus, 'VALID'>]}</Alert>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href={ROUTES.forgotPassword} className="font-medium text-link hover:underline">
              Pedir novo link
            </Link>
            <Link href={ROUTES.login} className="font-medium text-link hover:underline">
              Voltar ao login
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
