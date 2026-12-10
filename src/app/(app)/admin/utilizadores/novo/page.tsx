import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { UserForm } from '@/features/admin/components/UserForm';
import { ORG_ROLES } from '@/features/admin/schemas/admin.schema';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Novo utilizador' };

export default async function NewUserPage() {
  const session = await requireRole('SUPER_ADMIN', 'BU_ADMIN');
  const roles = session.user.role === 'SUPER_ADMIN' ? [...ORG_ROLES] : ORG_ROLES.filter((r) => r !== 'SUPER_ADMIN');
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Novo utilizador" description="O utilizador recebe um link para definir a palavra-passe (válido 72 horas)." />
      <UserForm businessUnits={session.businessUnits} assignableRoles={roles} />
    </div>
  );
}
