export type ImportAction = 'CREATE' | 'UPDATE' | 'UNCHANGED' | 'ERROR';

export interface ImportRow {
  row: number;
  action: ImportAction;
  sku: string | null;
  name: string | null;
  errors: string[];
  warnings: string[];
  changes: string[];
}

export interface ImportPreview {
  fileName: string;
  totalRows: number;
  summary: Record<ImportAction, number>;
  ignoredHeaders: string[];
  rows: ImportRow[];
}

export interface ImportOutcome extends ImportPreview {
  created: number;
  updated: number;
  failed: number;
}

export const IMPORT_ACTION_LABEL: Record<ImportAction, string> = {
  CREATE: 'Novo',
  UPDATE: 'A atualizar',
  UNCHANGED: 'Sem alterações',
  ERROR: 'Com erro',
};

export const MAX_IMPORT_MB = 3;

/** Colunas do modelo, pela ordem (UC-S05 A3) — igual ao modelo gerado pela API. */
export const IMPORT_COLUMNS: Array<{ header: string; required: boolean; format: string; example: string }> = [
  { header: 'Nome', required: true, format: 'Texto, 2 a 150 caracteres', example: 'Arroz Agulha 1kg' },
  { header: 'SKU', required: false, format: 'Vazio = gerado pela categoria. Se já existir, atualiza esse produto', example: 'ARR-0001' },
  { header: 'Códigos de Barras', required: false, format: 'Vários separados por ";"', example: '5601234567890' },
  { header: 'Categoria', required: true, format: 'Código ou nome de uma categoria ativa ("Pai > Filho" se o nome se repetir)', example: 'Mercearia > Arroz' },
  { header: 'Unidade', required: true, format: 'Código ou nome da unidade de medida', example: 'UN' },
  { header: 'Preço de Custo', required: true, format: 'Número ≥ 0', example: '850' },
  { header: 'Preço de Venda', required: false, format: 'Número ≥ 0', example: '1100' },
  { header: 'Controla Validade', required: false, format: 'Sim ou Não (vazio = Não)', example: 'Não' },
  { header: 'Stock Mínimo', required: false, format: 'Número ≥ 0 (vazio = 0)', example: '20' },
  { header: 'Stock Máximo', required: false, format: 'Número superior ao mínimo', example: '200' },
  { header: 'IVA (%)', required: false, format: 'Número entre 0 e 100', example: '14' },
  { header: 'Dias de Alerta de Validade', required: false, format: 'Inteiro 0 a 365 (vazio = 7)', example: '7' },
  { header: 'Marca', required: false, format: 'Texto, até 80 caracteres', example: 'Tio Lucas' },
  { header: 'Descrição', required: false, format: 'Texto, até 1000 caracteres', example: 'Arroz agulha embalado' },
  { header: 'Fornecedor Preferencial', required: false, format: 'Código, NIF ou nome do fornecedor', example: 'FOR-0001' },
  {
    header: 'Embalagens',
    required: false,
    format: 'Nome=quantidade da unidade base; várias separadas por ";" (numa atualização substituem as atuais)',
    example: 'Caixa 12=12; Fardo 6=6',
  },
];
