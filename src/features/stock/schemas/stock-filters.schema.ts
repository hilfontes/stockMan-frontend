import { z } from 'zod';
import { param, type SearchParamsRecord } from '@/lib/utils';

const TABS = ['ALL', 'LOW', 'OUT', 'EXCESS', 'EXPIRING'] as const;
const SORTS = ['name', 'sku', 'category', 'incoming', 'quantity', 'status', 'price', 'value', 'daysLeft', 'lastMovement'] as const;

const optionalUuid = z.uuid().optional().catch(undefined);
const optionalDate = z.iso.date().optional().catch(undefined);
const optionalNumber = z.coerce.number().min(0).optional().catch(undefined);

/** Filtros da lista de stock refletidos no URL (UC-S06 RNF 2). Valores inválidos são ignorados. */
export const stockFiltersSchema = z.object({
  tab: z.enum(TABS).catch('ALL'),
  search: z.string().trim().max(100).optional().catch(undefined),
  categoryId: optionalUuid,
  stockPointId: optionalUuid,
  tracksExpiry: z.enum(['true', 'false']).optional().catch(undefined),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional().catch(undefined),
  from: optionalDate,
  to: optionalDate,
  minValue: optionalNumber,
  maxValue: optionalNumber,
  sort: z.enum(SORTS).optional().catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().refine((n) => [10, 25, 50, 100].includes(n)).catch(10),
});

export type StockFilters = z.infer<typeof stockFiltersSchema>;

export function parseStockFilters(params: SearchParamsRecord): StockFilters {
  const raw: Record<string, string | undefined> = {};
  for (const key of Object.keys(stockFiltersSchema.shape)) raw[key] = param(params, key);
  return stockFiltersSchema.parse(raw);
}
