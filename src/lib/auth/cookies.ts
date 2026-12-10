/** Token JWT da API (HttpOnly; nunca acessível ao JavaScript do browser). */
export const SESSION_COOKIE = 'sm_token';
/** Contexto ativo do seletor (UN / ponto de stock). */
export const CONTEXT_COOKIE = 'sm_ctx';
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
/** Desafio 2FA entre a password e o código (HttpOnly, 5 minutos — UC-A01). */
export const MFA_COOKIE = 'sm_mfa';
