import { ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Alert } from '@/components/ui/alert';
import { TwoFactorLoginForm } from '@/features/auth/components/TwoFactorLoginForm';
import { TwoFactorOnboardingForm } from '@/features/auth/components/TwoFactorOnboardingForm';
import { qrFor } from '@/features/auth/qr';
import type { TwoFactorSetup } from '@/features/auth/types';
import { apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { MFA_COOKIE } from '@/lib/auth/cookies';

export const metadata: Metadata = { title: 'Verificação em dois passos' };

interface Props {
  searchParams: Promise<{ configurar?: string; next?: string }>;
}

/** UC-A01 — passo 2FA do login (código) ou configuração da aplicação autenticadora (onboarding). */
export default async function TwoFactorPage({ searchParams }: Props) {
  const { configurar, next } = await searchParams;
  const challengeToken = (await cookies()).get(MFA_COOKIE)?.value;
  if (!challengeToken) redirect('/login?motivo=verificacao-expirada');

  let setup: (TwoFactorSetup & { qrDataUrl: string }) | null = null;
  let setupError: string | null = null;
  if (configurar) {
    try {
      const result = await apiRequest<TwoFactorSetup>('/auth/2fa/setup', { method: 'POST', body: { challengeToken }, authenticated: false });
      setup = { ...result, qrDataUrl: await qrFor(result.otpauthUrl) };
    } catch (error) {
      if (isApiError(error) && error.code === 'MFA_CHALLENGE_INVALID') redirect('/login?motivo=verificacao-expirada');
      if (isApiError(error) && error.code === 'TWO_FACTOR_ALREADY_ENABLED') redirect(`/login/2fa${next ? `?next=${encodeURIComponent(next)}` : ''}`);
      setupError = isApiError(error) ? error.message : 'Não foi possível iniciar a configuração. Tente novamente.';
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-link">
          <ShieldCheck className="size-6" aria-hidden />
        </span>
        <h1 className="text-2xl font-semibold">{configurar ? 'Configurar a verificação em dois passos' : 'Verificação em dois passos'}</h1>
        <p className="text-sm text-muted">
          {configurar
            ? 'A sua Organização exige a verificação em dois passos. Configure a aplicação autenticadora para concluir o login.'
            : 'Introduza o código gerado pela aplicação autenticadora.'}
        </p>
      </div>
      {setupError && <Alert tone="error">{setupError}</Alert>}
      {setup ? (
        <TwoFactorOnboardingForm qrDataUrl={setup.qrDataUrl} secret={setup.secret} accountName={setup.accountName} next={next} />
      ) : (
        !configurar && <TwoFactorLoginForm next={next} />
      )}
    </div>
  );
}
