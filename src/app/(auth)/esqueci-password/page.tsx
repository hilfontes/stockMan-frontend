import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';

export const metadata: Metadata = { title: 'Esqueci a password' };

/** UC-A02 — Recuperação de password. */
export default function ForgotPasswordPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Esqueci a password</h1>
        <p className="text-sm text-muted">Indique o email da sua conta. Enviamos um link para definir uma nova password, válido durante 15 minutos.</p>
      </div>
      <ForgotPasswordForm />
    </div>
  );
}
