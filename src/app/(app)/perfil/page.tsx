import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ROLE_LABELS } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import { PERMISSION_LABELS } from '@/features/admin/types';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'O meu perfil' };

export default async function ProfilePage() {
  const session = await getSession();
  const { user } = session;
  const points = session.businessUnits.flatMap((u) => u.stockPoints.map((p) => `${p.name} (${u.code})`));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="O meu perfil" description={user.email} />
      <Card>
        <CardHeader>
          <CardTitle>Conta</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Nome</dt>
              <dd className="font-medium">{user.name}</dd>
            </div>
            <div>
              <dt className="text-muted">Perfil</dt>
              <dd className="font-medium">{ROLE_LABELS[user.role]}</dd>
            </div>
            {session.organization && (
              <div>
                <dt className="text-muted">Organização</dt>
                <dd className="font-medium">{session.organization.name}</dd>
              </div>
            )}
            {user.permissions.length > 0 && (
              <div>
                <dt className="text-muted">Permissões adicionais</dt>
                <dd className="font-medium">{user.permissions.map((p) => PERMISSION_LABELS[p]).join(', ')}</dd>
              </div>
            )}
            {points.length > 0 && (
              <div className="sm:col-span-2">
                <dt className="text-muted">Pontos de stock acessíveis</dt>
                <dd className="font-medium">{points.join(' · ')}</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Segurança</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">Alterar a password, verificação em dois passos e as suas sessões.</p>
          <Link href={ROUTES.security} className="shrink-0 text-sm font-medium text-link hover:underline">
            Abrir segurança
          </Link>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Aparência</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">Tema diurno, noturno ou de acordo com o sistema. A escolha fica guardada no seu perfil.</p>
          <ThemeToggle />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Notificações</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">Escolha que avisos também recebe por email. As notificações no sistema mantêm-se sempre.</p>
          <Link href="/perfil/notificacoes" className="shrink-0 text-sm font-medium text-link hover:underline">
            Preferências de email
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
