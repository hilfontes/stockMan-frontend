import { ROUTES } from '@/constants/routes';

export const INVENTORY_ROUTES = {
  list: ROUTES.inventory,
  new: `${ROUTES.inventory}/novo`,
  detail: (id: string) => `${ROUTES.inventory}/${id}`,
  edit: (id: string) => `${ROUTES.inventory}/${id}/editar`,
  sheet: (id: string) => `${ROUTES.inventory}/${id}/folha`,
  differences: (id: string) => `${ROUTES.inventory}/${id}/diferencas`,
  exportCsv: (id: string) => `/api/inventories/${id}/export`,
};
