import type { Paginated } from '@/types/api';

export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH';

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  entityType: string | null;
  entityId: string | null;
  priority: NotificationPriority;
  read: boolean;
  readAt: string | null;
  emailed: boolean;
  createdAt: string;
}

export type NotificationList = Paginated<NotificationItem> & { unread: number };

/** Resposta do route handler do sino (contador + últimas notificações). */
export interface BellData {
  unread: number;
  items: NotificationItem[];
}

export interface PreferenceType {
  type: string;
  label: string;
  email: boolean;
}

export interface NotificationPreferences {
  email: string;
  emailNotifications: boolean;
  groups: { key: string; label: string; types: PreferenceType[] }[];
}

export type EmailStatus = 'PENDING' | 'SENT' | 'FAILED' | 'LOGGED';

export interface OutboxEmail {
  id: string;
  organizationId: string | null;
  organizationName: string | null;
  toAddress: string;
  subject: string;
  template: string;
  status: EmailStatus;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  sentAt: string | null;
  hasAttachments: boolean;
}

export type OutboxList = Paginated<OutboxEmail> & { templates: string[]; devMode: boolean };
