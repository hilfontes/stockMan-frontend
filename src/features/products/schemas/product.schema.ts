import { z } from 'zod';

const emptyToUndefined = (v: unknown) => (v === '' || v === null ? undefined : v);
const optionalNumber = (schema: z.ZodNumber) => z.preprocess(emptyToUndefined, z.coerce.number().pipe(schema).optional());
const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, `Máximo ${max} caracteres`).optional());

export const productFormSchema = z
  .object({
    sku: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9][A-Z0-9._-]{0,39}$/, 'Até 40 caracteres: letras, números, ".", "_" ou "-"')
        .optional(),
    ),
    name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(150, 'Máximo 150 caracteres'),
    categoryId: z.uuid('Escolha a categoria'),
    unitOfMeasureId: z.uuid('Escolha a unidade de medida'),
    costPrice: z.coerce.number({ error: 'Indique o preço de custo' }).min(0, 'Não pode ser negativo'),
    salePrice: optionalNumber(z.number().min(0, 'Não pode ser negativo')),
    vatRate: optionalNumber(z.number().min(0).max(100, 'Entre 0 e 100')),
    brand: optionalText(80),
    description: optionalText(1000),
    tracksExpiry: z.preprocess((v) => v === 'on' || v === 'true', z.boolean()),
    expiryAlertDays: z.coerce.number().int().min(0).max(365).default(7),
    defaultMinStock: z.coerce.number().min(0, 'Não pode ser negativo').default(0),
    defaultMaxStock: optionalNumber(z.number().min(0)),
    barcodes: z.preprocess(
      (v) =>
        String(v ?? '')
          .split(/[\s,;]+/)
          .map((code) => code.trim())
          .filter(Boolean),
      z.array(z.string().min(4, 'Código de barras com pelo menos 4 caracteres').max(40)).max(20),
    ),
    packagings: z.array(z.object({ name: z.string().trim().min(1).max(40), factor: z.coerce.number().positive('Fator > 0') })).max(10),
  })
  .refine((p) => p.defaultMaxStock === undefined || p.defaultMaxStock > p.defaultMinStock, {
    path: ['defaultMaxStock'],
    message: 'O máximo tem de ser superior ao mínimo',
  })
  .refine((p) => new Set(p.barcodes).size === p.barcodes.length, { path: ['barcodes'], message: 'Códigos de barras repetidos' });

export type ProductFormValues = z.infer<typeof productFormSchema>;

/** Converte o FormData do formulário (embalagens em listas paralelas) num objeto. */
export function productFormInput(formData: FormData): Record<string, unknown> {
  const names = formData.getAll('packagingName').map(String);
  const factors = formData.getAll('packagingFactor').map(String);
  const packagings = names
    .map((name, i) => ({ name, factor: factors[i] ?? '' }))
    .filter((p) => p.name.trim() || p.factor.trim());
  const input: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (key !== 'packagingName' && key !== 'packagingFactor' && !key.startsWith('$')) input[key] = value;
  }
  input.packagings = packagings;
  return input;
}
