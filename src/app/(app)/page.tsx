import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { getSession } from '@/lib/auth/session';

export default async function HomePage() {
  const session = await getSession();
  redirect(session.user.role === 'PLATFORM_ADMIN' ? ROUTES.platform.organizations : ROUTES.dashboard);
}
