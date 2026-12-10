import type { Session } from '@/types/api';

/** Pontos acessíveis ao utilizador (agrupados por UN), limitados à UN do contexto quando existe. */
export function receivingPoints(session: Session, businessUnitId?: string) {
  return session.businessUnits
    .filter((u) => !businessUnitId || u.id === businessUnitId)
    .flatMap((u) => u.stockPoints.map((p) => ({ id: p.id, name: `${p.code} — ${p.name}`, group: `${u.name} (${u.code})` })));
}
