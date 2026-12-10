import { ROUTES } from '@/constants/routes';

export const REQUISITION_ROUTES = {
  list: ROUTES.requisitions,
  new: `${ROUTES.requisitions}/nova`,
  detail: (id: string) => `${ROUTES.requisitions}/${id}`,
  edit: (id: string) => `${ROUTES.requisitions}/${id}/editar`,
};
