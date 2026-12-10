import { z } from 'zod';

const emptyToUndefined = (v: unknown) => (v === null || (typeof v === 'string' && v.trim() === '') ? undefined : v);
const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, `Máximo ${max} caracteres`).optional());

/** UC-S14 — Ficha do fornecedor (mesmas regras da API). */
export const supplierFormSchema = z.object({
  code: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9-]{2,10}$/, '2 a 10 letras, números ou "-"')
      .optional(),
  ),
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(150, 'Máximo 150 caracteres'),
  nif: z.string().trim().min(5, 'Mínimo 5 caracteres').max(30, 'Máximo 30 caracteres'),
  contactName: optionalText(120),
  phone: optionalText(30),
  email: z.preprocess(emptyToUndefined, z.email('Email inválido').optional()),
  address: optionalText(250),
  country: optionalText(80),
  province: optionalText(80),
  leadTimeDays: z.preprocess(
    emptyToUndefined,
    z.coerce.number({ error: 'Indique um número' }).int('Número inteiro de dias').min(0, 'Entre 0 e 365').max(365, 'Entre 0 e 365').optional(),
  ),
  notes: optionalText(1000),
});

export type SupplierFormValues = z.infer<typeof supplierFormSchema>;
