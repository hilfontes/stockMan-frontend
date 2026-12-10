import type { BadgeTone } from '@/components/ui/badge';
import type { EmailStatus } from './types';

export const EMAIL_STATUS: Record<EmailStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: 'Pendente', tone: 'low' },
  SENT: { label: 'Enviado', tone: 'ok' },
  FAILED: { label: 'Falhou', tone: 'out' },
  LOGGED: { label: 'Gravado (sem SMTP)', tone: 'info' },
};
