import type { Role } from '@/types/api';

export interface LoginSuccess {
  accessToken: string;
  expiresIn: string;
  userId: string;
  role: Role;
  sessionId: string;
  previousSessionEnded: boolean;
  recoveryCodes?: string[];
  recoveryCodesRemaining?: number;
}

export interface MfaChallenge {
  twoFactorRequired: true;
  setupRequired: boolean;
  challengeToken: string;
  challengeExpiresIn: number;
}

export type LoginResult = LoginSuccess | MfaChallenge;

export interface TwoFactorSetup {
  secret: string;
  otpauthUrl: string;
  accountName: string;
}

export interface TwoFactorStatus {
  enabled: boolean;
  mandatory: boolean;
  enabledAt: string | null;
  recoveryCodesRemaining: number;
  lockedUntil: string | null;
  passwordChangedAt: string | null;
}

export type SessionEndReason =
  | 'LOGOUT'
  | 'IDLE_TIMEOUT'
  | 'EXPIRED'
  | 'SUPERSEDED'
  | 'FORCED_BY_ADMIN'
  | 'PASSWORD_CHANGED'
  | 'ACCOUNT_LOCKED'
  | 'ACCOUNT_DISABLED';

export interface MySession {
  id: string;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  endedAt: string | null;
  endReason: SessionEndReason | null;
  ip: string | null;
  userAgent: string | null;
  twoFactorMethod: string | null;
  current: boolean;
  active: boolean;
  durationMinutes: number;
}

export type ResetTokenStatus = 'VALID' | 'EXPIRED' | 'USED' | 'INVALID';
