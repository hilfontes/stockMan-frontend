import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { ActivateForm } from '@/features/auth/components/ActivateForm';

export const metadata: Metadata = { title: 'Ativar conta' };

interface ActivatePageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function ActivatePage({ searchParams }: ActivatePageProps) {
  const { token } = await searchParams;
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Ativar conta</h1>
        <p className="text-sm text-muted">Defina a palavra-passe para concluir a ativação.</p>
      </div>
      {token ? (
        <ActivateForm token={token} />
      ) : (
        <Alert tone="error">
          Link de ativação inválido. Peça um novo convite ao administrador ou{' '}
          <Link href="/login" className="underline">
            volte ao login
          </Link>
          .
        </Alert>
      )}
    </div>
  );
}
