import { getNotifications } from '@/features/notifications/queries';
import type { BellData } from '@/features/notifications/types';

export const dynamic = 'force-dynamic';

/** Sino de notificações (00-visao-geral 5.2.4): contador e as 8 mais recentes, consultado pelo browser. */
export async function GET() {
  const data = await getNotifications({ page: 1, pageSize: 8 });
  const body: BellData = { unread: data.unread, items: data.items };
  return Response.json(body, { headers: { 'Cache-Control': 'no-store' } });
}
