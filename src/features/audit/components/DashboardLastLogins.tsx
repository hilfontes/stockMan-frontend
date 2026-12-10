import 'server-only';
import { ROUTES } from '@/constants/routes';
import { getAuditCatalog, getAuditStats } from '../queries/get-audit';
import { LastLogins } from './LastLogins';

/** UC-A05 recomendação 4 — "Últimos Acessos" no dashboard (Super Admin e Admin de UN). Falhas não bloqueiam o dashboard. */
export async function DashboardLastLogins() {
  const [stats, catalog] = await Promise.all([getAuditStats({}).catch(() => null), getAuditCatalog().catch(() => null)]);
  if (!stats || !catalog) return null;
  return (
    <LastLogins
      logins={stats.lastLogins.slice(0, 5)}
      timeZone={catalog.timeZone}
      userHref={(userId) => `${ROUTES.audit}?userId=${userId}`}
      showAll={`${ROUTES.audit}?action=LOGIN_SUCCEEDED`}
    />
  );
}
