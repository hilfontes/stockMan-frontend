import { Suspense, type ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ContextSelector } from '@/components/layout/ContextSelector';
import { ThemeSync } from '@/components/layout/ThemeSync';
import { UserMenu } from '@/components/layout/UserMenu';
import { navigationFor } from '@/constants/navigation';
import { IdleGuard } from '@/features/auth/components/IdleGuard';
import { SessionNotice } from '@/features/auth/components/SessionNotice';
import { getNavBadges } from '@/features/dashboard/queries/get-dashboard';
import { contextParams, getActiveContext } from '@/lib/auth/context';
import { getSession } from '@/lib/auth/session';

export default async function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  const isPlatform = session.user.role === 'PLATFORM_ADMIN';
  const context = isPlatform ? null : await getActiveContext(session);
  // Não bloqueia o layout: os badges chegam por streaming (Suspense no menu).
  const badges = context ? getNavBadges(contextParams(context)) : null;

  return (
    <>
      <ThemeSync preference={session.user.theme} />
      <IdleGuard idleMinutes={session.security.idleMinutes} warningMinutes={session.security.warningMinutes} />
      <AppShell
        sections={navigationFor(session.user.role, session.user.permissions)}
        badges={badges}
        showSearch={!isPlatform}
        contextSelector={
          context ? (
            <ContextSelector
              organizationName={session.organization?.name ?? ''}
              businessUnits={session.businessUnits}
              canSeeAllUnits={session.user.role === 'SUPER_ADMIN' || session.businessUnits.length > 1}
              active={context}
            />
          ) : (
            <div className="rounded-xl border border-border bg-primary-soft px-3 py-2 text-xs font-medium text-link">
              Área da Plataforma
            </div>
          )
        }
        userMenu={<UserMenu name={session.user.name} email={session.user.email} role={session.user.role} />}
      >
        <Suspense fallback={null}>
          <SessionNotice />
        </Suspense>
        {children}
      </AppShell>
    </>
  );
}
