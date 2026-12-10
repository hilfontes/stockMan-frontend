/**
 * Converte FormData num objeto simples: campos vazios são omitidos (ou null quando
 * `nullable`), checkboxes em boolean e listas repetidas em arrays.
 */
export function formDataToObject(
  formData: FormData,
  options: { booleans?: string[]; arrays?: string[]; nullable?: boolean } = {},
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith('$')) continue;
    if (options.arrays?.includes(key)) {
      result[key] = formData.getAll(key).map(String).filter(Boolean);
      continue;
    }
    const value = formData.get(key);
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (trimmed === '') {
      if (options.nullable) result[key] = null;
      continue;
    }
    result[key] = trimmed;
  }
  for (const key of options.booleans ?? []) result[key] = formData.get(key) === 'on' || formData.get(key) === 'true';
  for (const key of options.arrays ?? []) result[key] ??= [];
  return result;
}
