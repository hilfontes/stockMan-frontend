import 'server-only';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { CONTEXT_COOKIE } from '@/lib/auth/cookies';
import type { Session } from '@/types/api';

const contextSchema = z.object({ bu: z.uuid().optional(), sp: z.uuid().optional() });

/** Contexto ativo validado contra as UN/pontos da sessão (nunca confia no cookie). */
export interface ActiveContext {
  businessUnitId?: string;
  stockPointId?: string;
  label: string;
  sublabel: string;
  stockPointCount: number;
}

export async function getActiveContext(session: Session): Promise<ActiveContext> {
  const raw = (await cookies()).get(CONTEXT_COOKIE)?.value;
  let parsed: z.infer<typeof contextSchema> = {};
  if (raw) {
    try {
      const result = contextSchema.safeParse(JSON.parse(raw));
      if (result.success) parsed = result.data;
    } catch {
      parsed = {};
    }
  }

  const units = session.businessUnits;
  const allPoints = units.flatMap((u) => u.stockPoints);
  const unit = units.find((u) => u.id === parsed.bu);
  const point = (unit?.stockPoints ?? allPoints).find((p) => p.id === parsed.sp);
  const orgName = session.organization?.name ?? 'StockMan';

  if (point) {
    const owner = units.find((u) => u.stockPoints.some((p) => p.id === point.id));
    return {
      businessUnitId: owner?.id,
      stockPointId: point.id,
      label: owner?.name ?? orgName,
      sublabel: point.name,
      stockPointCount: 1,
    };
  }
  if (unit) {
    return {
      businessUnitId: unit.id,
      label: unit.name,
      sublabel: `Todos os ${unit.stockPoints.length} pontos`,
      stockPointCount: unit.stockPoints.length,
    };
  }
  const single = units.length === 1 ? units[0] : undefined;
  return {
    label: single && session.user.role !== 'SUPER_ADMIN' ? single.name : orgName,
    sublabel: units.length > 1 ? `Todas as UN · ${allPoints.length} pontos` : `Todos os ${allPoints.length} pontos`,
    stockPointCount: allPoints.length,
  };
}

/** Parâmetros de contexto a enviar à API. */
export function contextParams(context: ActiveContext): { businessUnitId?: string; stockPointId?: string } {
  return { businessUnitId: context.businessUnitId, stockPointId: context.stockPointId };
}
