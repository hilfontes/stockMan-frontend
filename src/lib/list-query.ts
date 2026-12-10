import { param, type SearchParamsRecord } from './utils';

const PAGE_SIZES = [10, 25, 50, 100];

/** Lê paginação/pesquisa/estado do URL com valores seguros. */
export function listQueryFrom(params: SearchParamsRecord, extra: string[] = []) {
  const page = Number(param(params, 'page'));
  const pageSize = Number(param(params, 'pageSize'));
  const status = param(params, 'status');
  const query: Record<string, string | number | undefined> & { page: number; pageSize: number } = {
    search: param(params, 'search')?.slice(0, 100),
    status: status === 'ACTIVE' || status === 'INACTIVE' || status === 'PENDING_ACTIVATION' ? status : undefined,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZES.includes(pageSize) ? pageSize : 10,
  };
  for (const key of extra) query[key] = param(params, key);
  return query;
}
