import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { PreferencesForm } from '@/features/notifications/components/PreferencesForm';
import { getNotificationPreferences } from '@/features/notifications/queries';

export const metadata: Metadata = { title: 'Preferências de notificação' };

/** UC-S11 "Preferências" — o utilizador pode desativar emails (não as notificações no sistema). */
export default async function NotificationPreferencesPage() {
  const preferences = await getNotificationPreferences();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Preferências de notificação"
        description="Escolha que avisos também recebe por email"
        actions={
          <Link href={ROUTES.profile} className={buttonVariants({ variant: 'secondary' })}>
            <ArrowLeft aria-hidden /> O meu perfil
          </Link>
        }
      />
      <PreferencesForm initial={preferences} />
    </div>
  );
}
