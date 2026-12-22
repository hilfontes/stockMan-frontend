import { ROUTES } from '@/constants/routes';

export const SALE_ROUTES = {
  list: ROUTES.sales,
  new: `${ROUTES.sales}/nova`,
  detail: (id: string) => `${ROUTES.sales}/${id}`,
  print: (id: string) => `${ROUTES.sales}/${id}/imprimir`,
};
