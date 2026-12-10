import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ROLE_LABELS } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import { InvitationPanel } from '@/features/admin/components/InvitationPanel';
import { StatusButton } from '@/features/admin/components/StatusButton';
import { UserForm } from '@/features/admin/components/UserForm';
import { getUser } from '@/features/admin/queries/get-admin';
import { ORG_ROLES } from '@/features/admin/schemas/admin.schema';
import { USER_STATUS_LABELS } from '@/features/admin/types';
import { UserSecurityCard } from '@/features/security/components/UserSecurityCard';
import { isApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/session';
import type { Role } from '@/types/api';

export const metadata: Metadata = { title: 'Utilizador' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ criado?: string }>;
}

export default async function UserPage({ params, searchParams }: Props) {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN');
  const { id } = await params;
  const { criado } = await searchParams;
  const user = await getUser(id).catch((error: unknown) => {
    if (isApiError(error) && [400, 403, 404].includes(error.status)) notFound();
    throw error;
  });
  const roles: Role[] = session.user.role === 'SUPER_ADMIN' ? [...ORG_ROLES] : ORG_ROLES.filter((r) => r !== 'SUPER_ADMIN');
  const isSelf = user.id === session.user.id;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={ROUTES.users} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Utilizadores
      </Link>
      <PageHeader
        title={user.name}
        description={`${user.email} · ${ROLE_LABELS[user.role]} · ${USER_STATUS_LABELS[user.status]}`}
        actions={
          !isSelf &&
          user.status !== 'PENDING_ACTIVATION' && (
            <StatusButton
              resource="users"
              id={user.id}
              active={user.status === 'ACTIVE'}
              confirmMessage="O utilizador deixa de conseguir entrar no StockMan. Continuar?"
            />
          )
        }
      />
      {user.status === 'PENDING_ACTIVATION' && (
        <Card>
          <CardHeader>
            <CardTitle>Convite de ativação</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-muted">O link de ativação foi enviado por email. Se não chegar, pode partilhá-lo diretamente ou reenviar o convite.</p>
            <InvitationPanel userId={user.id} initialUrl={user.activationUrl} />
          </CardContent>
        </Card>
      )}
      {user.status !== 'PENDING_ACTIVATION' && <UserSecurityCard user={user} isSelf={isSelf} />}
      <UserForm
        user={user}
        businessUnits={session.businessUnits}
        assignableRoles={roles.includes(user.role) ? roles : [user.role, ...roles]}
        notice={criado ? 'Utilizador criado.' : undefined}
      />
    </div>
  );
}
