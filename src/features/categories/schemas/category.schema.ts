import { z } from 'zod';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const categoryFieldsSchema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(80, 'Máximo 80 caracteres'),
  code: optionalText(10).refine((v) => !v || /^[A-Za-z0-9-]{2,10}$/.test(v), 'Código: 2 a 10 letras, números ou "-"'),
  description: optionalText(250),
  parentId: z
    .string()
    .optional()
    .transform((v) => (v ? v : undefined))
    .pipe(z.uuid().optional()),
});

/** Valida o ficheiro no servidor antes de o enviar à API (formato e tamanho). */
export function validateImage(file: FormDataEntryValue | null): { file?: File; error?: string } {
  if (!(file instanceof File) || file.size === 0) return {};
  if (!IMAGE_TYPES.includes(file.type)) return { error: 'Formatos aceites: JPG, PNG ou WebP' };
  if (file.size > MAX_IMAGE_BYTES) return { error: 'A imagem não pode exceder 2 MB' };
  return { file };
}
