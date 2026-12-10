import { ROUTES } from '@/constants/routes';

export const RECEIPT_ROUTES = {
  list: `${ROUTES.receiving}?vista=fornecedor`,
  new: `${ROUTES.receiving}/nova`,
  detail: (id: string) => `${ROUTES.receiving}/${id}`,
  edit: (id: string) => `${ROUTES.receiving}/${id}/editar`,
};
