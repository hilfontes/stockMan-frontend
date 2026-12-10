import type { RecordStatus, Session } from '@/types/api';

export interface Supplier {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  nif: string;
  address: string | null;
  country: string | null;
  province: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  leadTimeDays: number | null;
  notes: string | null;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierListRow extends Supplier {
  productCount: number;
  lastReceiptAt: string | null;
}

/** UC-S14 — Super Admin, Admin da UN ou permissão "Gerir Catálogo" (a API volta a validar). */
export function canManageSuppliers(session: Session): boolean {
  return (
    session.user.role === 'SUPER_ADMIN' || session.user.role === 'BU_ADMIN' || session.user.permissions.includes('MANAGE_CATALOG')
  );
}
