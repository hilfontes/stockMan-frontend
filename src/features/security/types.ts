import type { Role } from '@/types/api';

export interface ActiveSession {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: Role;
  organizationName: string | null;
  businessUnitName: string | null;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  ip: string | null;
  userAgent: string | null;
  twoFactorMethod: string | null;
  extendedSessionTimeout: boolean;
  current: boolean;
  idle: boolean;
  idleMinutes: number;
}

export interface LockedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  organizationName: string | null;
  businessUnitId: string | null;
  lockedAt: string;
  lockedReason: string | null;
}

export interface PlatformSettings {
  sessionIdleMinutes: number;
  sessionIdleMinutesExtended: number;
  sessionWarningMinutes: number;
  singleSessionPerUser: boolean;
  maxFailedLogins: number;
  failedLoginResetMinutes: number;
  requireTwoFactorPlatformAdmins: boolean;
}
