import { ROUTES } from '@/constants/routes';

export const ADJUSTMENT_ROUTES = {
  list: ROUTES.adjustments,
  new: `${ROUTES.adjustments}/novo`,
  detail: (id: string) => `${ROUTES.adjustments}/${id}`,
  edit: (id: string) => `${ROUTES.adjustments}/${id}/editar`,
};
