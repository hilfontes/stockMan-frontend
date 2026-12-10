import { z } from 'zod';
import { param, type SearchParamsRecord } from '@/lib/utils';
import { MOVEMENT_TYPES, type MovementType } from '../types';

const DAY = 86_400_000;
const optionalUuid = z.uuid().optional().catch(undefined);
const optionalDate = z.iso.date().optional().catch(undefined);

/** Data (AAAA-MM-DD, UTC — a mesma referência da API). */
export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Filtros de UC-S10 refletidos no URL. Valores inválidos são ignorados. */
export const movementFiltersSchema = z.object({
  from: optionalDate,
  to: optionalDate,
  stockPointId: optionalUuid,
  productId: optionalUuid,
  categoryId: optionalUuid,
  type: z
    .string()
    .optional()
    .transform((value) => {
      const types = (value ?? '')
        .split(',')
        .map((t) => t.trim())
        .filter((t): t is MovementType => (MOVEMENT_TYPES as readonly string[]).includes(t));
      return types.length ? [...new Set(types)] : undefined;
    })
    .catch(undefined),
  direction: z.enum(['IN', 'OUT']).optional().catch(undefined),
  document: z.string().trim().max(60).optional().catch(undefined),
  userId: optionalUuid,
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((n) => [10, 25, 50, 100].includes(n))
    .catch(50),
});

export type MovementFilters = Omit<z.infer<typeof movementFiltersSchema>, 'from' | 'to'> & {
  /** Período efetivo (por omissão os últimos 30 dias até hoje). */
  from: string;
  to: string;
};

export function parseMovementFilters(params: SearchParamsRecord): MovementFilters {
  const raw: Record<string, string | undefined> = {};
  for (const key of Object.keys(movementFiltersSchema.shape)) raw[key] = param(params, key) || undefined;
  const parsed = movementFiltersSchema.parse(raw);
  const to = parsed.to ?? isoDay(new Date());
  const from = parsed.from ?? isoDay(new Date(new Date(`${to}T00:00:00Z`).getTime() - 30 * DAY));
  return { ...parsed, from, to };
}
