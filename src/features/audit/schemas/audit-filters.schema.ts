import { z } from 'zod';
import { param, type SearchParamsRecord } from '@/lib/utils';

const DAY = 86_400_000;
const optionalUuid = z.uuid().optional().catch(undefined);
const optionalDate = z.iso.date().optional().catch(undefined);
const optionalText = (max: number) => z.string().trim().max(max).optional().catch(undefined);
const list = (pattern: RegExp) =>
  z
    .string()
    .optional()
    .transform((value) => {
      const items = (value ?? '')
        .split(',')
        .map((v) => v.trim())
        .filter((v) => pattern.test(v));
      return items.length ? [...new Set(items)].join(',') : undefined;
    })
    .catch(undefined);

/** Filtros da pesquisa de auditoria refletidos no URL (UC-A05). Valores inválidos são ignorados. */
export const auditFiltersSchema = z.object({
  from: optionalDate,
  to: optionalDate,
  userId: optionalUuid,
  user: optionalText(120),
  action: list(/^[A-Z0-9_]{2,80}$/),
  category: list(/^(AUTH|ACCOUNT|SECURITY|DOCUMENTS|CATALOG|ADMINISTRATION|PLATFORM|REPORTS|AUDIT|OTHER)$/),
  result: z.enum(['SUCCESS', 'FAILED']).optional().catch(undefined),
  severity: list(/^(LOW|MEDIUM|HIGH|CRITICAL)$/),
  entityType: z.string().regex(/^[A-Za-z]{2,60}$/).optional().catch(undefined),
  entityId: optionalText(100),
  ip: z.string().trim().regex(/^[0-9a-fA-F.:]{1,45}$/).optional().catch(undefined),
  search: optionalText(200),
  businessUnitId: optionalUuid,
  organizationId: z.string().regex(/^(PLATFORM|[0-9a-fA-F-]{36})$/).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((n) => [10, 25, 50, 100].includes(n))
    .catch(25),
});

export type AuditFilters = Omit<z.infer<typeof auditFiltersSchema>, 'from' | 'to'> & { from: string; to: string };

export const AUDIT_FILTER_KEYS = Object.keys(auditFiltersSchema.shape).filter((k) => k !== 'page' && k !== 'pageSize');

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Por omissão: os últimos 30 dias até hoje. */
export function parseAuditFilters(params: SearchParamsRecord): AuditFilters {
  const raw: Record<string, string | undefined> = {};
  for (const key of Object.keys(auditFiltersSchema.shape)) raw[key] = param(params, key) || undefined;
  const parsed = auditFiltersSchema.parse(raw);
  const to = parsed.to ?? isoDay(new Date());
  const from = parsed.from ?? isoDay(new Date(new Date(`${to}T00:00:00Z`).getTime() - 30 * DAY));
  return { ...parsed, from, to };
}

/** Parâmetros para a API (sem a paginação quando é uma exportação). */
export function auditQueryParams(filters: AuditFilters, withPaging = true): Record<string, string | number | undefined> {
  const { page, pageSize, ...rest } = filters;
  return withPaging ? { ...rest, page, pageSize } : rest;
}
