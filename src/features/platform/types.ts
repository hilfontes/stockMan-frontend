import type { RecordStatus } from '@/types/api';

export interface OrganizationRow {
  id: string;
  code: string;
  name: string;
  nif: string | null;
  status: RecordStatus;
  createdAt: string;
  businessUnitCount: number;
  stockPointCount: number;
  userCount: number;
  /** UC-A01 — 2FA obrigatório para todos os utilizadores da Organização. */
  requireTwoFactor?: boolean;
  superAdmins: { id: string; name: string; email: string; status: string; lockedAt?: string | null }[];
}
