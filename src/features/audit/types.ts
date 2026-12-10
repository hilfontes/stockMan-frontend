export type AuditResult = 'SUCCESS' | 'FAILED';
export type AuditSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AuditCategory = 'AUTH' | 'ACCOUNT' | 'SECURITY' | 'DOCUMENTS' | 'CATALOG' | 'ADMINISTRATION' | 'PLATFORM' | 'REPORTS' | 'AUDIT' | 'OTHER';

/** Área da auditoria: a da Organização (Administração) ou a da Plataforma. */
export type AuditMode = 'organization' | 'platform';

export interface AuditUserRef {
  id: string | null;
  email: string | null;
  name: string | null;
}

export interface AuditEvent {
  id: string;
  createdAt: string;
  organization: { id: string; name: string | null } | null;
  user: AuditUserRef | null;
  action: string;
  actionLabel: string;
  category: AuditCategory;
  categoryLabel: string;
  result: AuditResult;
  severity: AuditSeverity;
  entityType: string;
  entityLabel: string;
  entityId: string | null;
  entityName: string | null;
  ip: string | null;
  sealed: boolean;
}

export interface AuditEventDetail extends Omit<AuditEvent, 'sealed'> {
  seq: string;
  before: unknown;
  after: unknown;
  details: unknown;
  userAgent: string | null;
  sessionId: string | null;
  chain: { sealed: boolean; chainIndex: string | null; prevHash: string | null; hash: string | null; hashValid: boolean | null };
}

export interface AuditListResult {
  items: AuditEvent[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuditStats {
  lastLogins: Array<{ id: string; createdAt: string; userId: string | null; userEmail: string | null; userName: string | null; ip: string | null; userAgent: string | null }>;
  eventsLast24h: number;
  failedLast24h: number;
  loginFailuresLast24h: number;
  highCriticalLast7d: number;
  chain: { sealed: number; unsealed: number; lastVerification: { at: string; ok: boolean; userEmail: string | null } | null };
}

export interface AuditCatalog {
  actions: Array<{ code: string; label: string; category: AuditCategory; severity: AuditSeverity }>;
  categories: Array<{ code: AuditCategory; label: string }>;
  severities: Array<{ code: AuditSeverity; label: string }>;
  results: Array<{ code: AuditResult; label: string }>;
  entityTypes: Array<{ code: string; label: string }>;
  exportLimits: { CSV: number; PDF: number };
  timeZone: string;
}

export interface AuditVerification {
  ok: boolean;
  checked: number;
  sealedNow: number;
  unsealed: number;
  lastIndex: string | null;
  lastHash: string | null;
  broken: { chainIndex: string; id: string; reason: 'INDEX_GAP' | 'PREV_HASH_MISMATCH' | 'HASH_MISMATCH' } | null;
  verifiedAt: string;
}

export interface SuperAdminRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: 'PENDING_ACTIVATION' | 'ACTIVE' | 'INACTIVE';
  locked: boolean;
  lockedAt: string | null;
  lockedReason: string | null;
  twoFactorEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  organization: { id: string; code: string; name: string; status: 'ACTIVE' | 'INACTIVE'; requireTwoFactor: boolean };
}

export const SEVERITY_LABELS: Record<AuditSeverity, string> = { LOW: 'Baixa', MEDIUM: 'Média', HIGH: 'Alta', CRITICAL: 'Crítica' };
export const RESULT_LABELS: Record<AuditResult, string> = { SUCCESS: 'Sucesso', FAILED: 'Falhado' };
