import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('Indique um email válido').trim().toLowerCase(),
  password: z.string().min(1, 'Indique a palavra-passe'),
});

/** Política de passwords (UC-A02 2.1) — igual à da API; usada também na lista de regras em tempo real. */
export const PASSWORD_RULES = [
  { key: 'MIN_LENGTH', label: 'Mínimo de 8 caracteres', test: (v: string) => v.length >= 8 },
  { key: 'UPPERCASE', label: 'Pelo menos uma letra maiúscula (A-Z)', test: (v: string) => /[A-Z]/.test(v) },
  { key: 'DIGIT', label: 'Pelo menos um número (0-9)', test: (v: string) => /\d/.test(v) },
  { key: 'SPECIAL', label: 'Pelo menos um carácter especial (! @ # $ % & * …)', test: (v: string) => /[^A-Za-z0-9\s]/.test(v) },
] as const;

const strongPassword = z.string().superRefine((value, ctx) => {
  for (const rule of PASSWORD_RULES) {
    if (!rule.test(value)) ctx.addIssue({ code: 'custom', message: rule.label });
  }
});

const MISMATCH = 'As passwords não coincidem.';

export const activateSchema = z
  .object({
    token: z.string().min(10, 'Link de ativação inválido'),
    password: strongPassword,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, { path: ['confirmPassword'], message: MISMATCH });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, 'Link inválido'),
    password: strongPassword,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, { path: ['confirmPassword'], message: MISMATCH });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Indique a password atual'),
    password: strongPassword,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, { path: ['confirmPassword'], message: MISMATCH })
  .refine((data) => data.password !== data.currentPassword, { path: ['password'], message: 'A nova password tem de ser diferente da atual' });

export const forgotPasswordSchema = z.object({ email: z.email('Indique um email válido').trim().toLowerCase() });

/** Código TOTP (6 dígitos) ou código de recuperação (XXXX-XXXX). */
export const twoFactorCodeSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/\s/g, ''))
  .pipe(z.string().regex(/^(\d{6}|[A-Za-z0-9]{4}-?[A-Za-z0-9]{4})$/, 'Indique o código de 6 dígitos ou um código de recuperação'));

export const reasonSchema = z.string().trim().min(10, 'Indique o motivo (mínimo 10 caracteres)').max(500);
