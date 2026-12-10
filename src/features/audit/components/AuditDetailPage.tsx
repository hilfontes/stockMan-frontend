import 'server-only';
import { notFound } from 'next/navigation';
import { isApiError } from '@/lib/api/errors';
import { param, type SearchParamsRecord } from '@/lib/utils';
import { getAuditCatalog, getAuditEvent } from '../queries/get-audit';
import type { AuditMode } from '../types';
import { AuditDetailView } from './AuditDetailView';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Carrega e apresenta o detalhe de um evento (a API aplica as regras de visibilidade e regista a consulta). */
export async function AuditDetailPage({ mode, id, searchParams }: { mode: AuditMode; id: string; searchParams: SearchParamsRecord }) {
  if (!UUID.test(id)) notFound();
  const [event, catalog] = await Promise.all([
    getAuditEvent(id).catch((error: unknown) => {
      if (isApiError(error) && [403, 404].includes(error.status)) return null;
      throw error;
    }),
    getAuditCatalog(),
  ]);
  if (!event) notFound();
  const back = param(searchParams, 'voltar');
  const backQuery = back && !back.includes('://') && !back.startsWith('/') ? back : undefined;
  return <AuditDetailView event={event} mode={mode} timeZone={catalog.timeZone} backQuery={backQuery} />;
}
