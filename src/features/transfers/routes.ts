import { ROUTES } from '@/constants/routes';
import type { TransferAction } from './types';

export const TRANSFER_ROUTES = {
  list: ROUTES.transfers,
  new: `${ROUTES.transfers}/nova`,
  detail: (id: string) => `${ROUTES.transfers}/${id}`,
  edit: (id: string) => `${ROUTES.transfers}/${id}/editar`,
  ship: (id: string) => `${ROUTES.transfers}/${id}/expedir`,
  receive: (id: string) => `${ROUTES.transfers}/${id}/receber`,
  guide: (id: string) => `${ROUTES.transfers}/${id}/guia`,
};

/** Destino do botão de ação principal na lista (as ações com dados abrem o ecrã próprio). */
export function actionHref(id: string, action: TransferAction): string {
  switch (action) {
    case 'EDIT':
      return TRANSFER_ROUTES.edit(id);
    case 'SHIP':
      return TRANSFER_ROUTES.ship(id);
    case 'RECEIVE':
      return TRANSFER_ROUTES.receive(id);
    case 'PRINT_GUIDE':
      return TRANSFER_ROUTES.guide(id);
    default:
      return TRANSFER_ROUTES.detail(id);
  }
}
