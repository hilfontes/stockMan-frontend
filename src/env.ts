import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

/** Variáveis de ambiente validadas no arranque (nunca usar process.env diretamente). */
export const env = createEnv({
  server: {
    API_URL: z.url('API_URL inválida'),
    COOKIE_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    // Segredo partilhado com a API (PROXY_SHARED_SECRET): só com ele a API aceita o IP reenviado
    API_PROXY_SECRET: z.string().min(32, 'API_PROXY_SECRET deve ter pelo menos 32 caracteres').optional(),
  },
  client: {},
  runtimeEnv: {
    API_URL: process.env.API_URL,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    API_PROXY_SECRET: process.env.API_PROXY_SECRET || undefined,
  },
});
