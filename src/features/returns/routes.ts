import { ROUTES } from '@/constants/routes';

export const RETURN_ROUTES = {
  list: ROUTES.returns,
  supplierList: `${ROUTES.returns}?vista=fornecedor`,
  originList: `${ROUTES.returns}?vista=origem`,
  new: `${ROUTES.returns}/nova`,
  detail: (id: string) => `${ROUTES.returns}/${id}`,
  edit: (id: string) => `${ROUTES.returns}/${id}/editar`,
  note: (id: string) => `${ROUTES.returns}/${id}/nota`,
  /** Retorno ao ponto de origem a partir de uma remessa recebida. */
  transferReturn: (transferId: string) => `${ROUTES.transfers}/${transferId}/devolver`,
};
