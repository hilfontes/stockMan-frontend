/** Motivo do fim de sessão devolvido pela API (SESSION_ENDED) → parâmetro `motivo` do login. */
export const SESSION_END_MOTIVES: Record<string, string> = {
  IDLE_TIMEOUT: 'inatividade',
  SUPERSEDED: 'outro-dispositivo',
  FORCED_BY_ADMIN: 'administrador',
  EXPIRED: 'expirada',
  PASSWORD_CHANGED: 'password-alterada',
  ACCOUNT_LOCKED: 'conta-bloqueada',
  ENDED: 'terminada',
};

/** Mensagens apresentadas no login (UC-A03 / UC-A02 / UC-A04). */
export const LOGIN_NOTICES: Record<string, string> = {
  inatividade: 'A sua sessão expirou por inatividade.',
  'outro-dispositivo': 'A sua sessão foi terminada porque iniciou sessão noutro dispositivo.',
  administrador: 'A sua sessão foi terminada pelo administrador.',
  expirada: 'A sua sessão expirou. Entre novamente.',
  'password-alterada': 'A password foi alterada. Entre novamente.',
  'conta-bloqueada': 'Esta conta encontra-se bloqueada. Contacte o administrador do sistema.',
  terminada: 'A sessão terminou. Entre novamente.',
  'verificacao-expirada': 'O pedido de verificação expirou. Inicie sessão novamente.',
};

export const SESSION_END_REASON_LABELS: Record<string, string> = {
  LOGOUT: 'Logout manual',
  IDLE_TIMEOUT: 'Timeout de inatividade',
  EXPIRED: 'Expirada (8 horas)',
  SUPERSEDED: 'Sessão noutro dispositivo',
  FORCED_BY_ADMIN: 'Forçado pelo administrador',
  PASSWORD_CHANGED: 'Password alterada',
  ACCOUNT_LOCKED: 'Conta bloqueada',
  ACCOUNT_DISABLED: 'Conta desativada',
};
