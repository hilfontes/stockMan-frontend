import { z } from 'zod';

const code = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9][A-Za-z0-9-]{1,9}$/, '2 a 10 letras, números ou "-"')
  .transform((v) => v.toUpperCase());
const name = z.string().trim().min(2, 'Mínimo 2 caracteres').max(150);
const text = (max: number) => z.string().trim().max(max).nullish();
const email = z.email('Email inválido').nullish();
/** Valor monetário opcional (campo vazio → omitido). */
const optionalAmount = z.preprocess(
  (v) => (v === null || v === '' ? undefined : typeof v === 'string' ? v.replace(',', '.') : v),
  z.coerce.number({ error: 'Indique um valor' }).min(0, 'Não pode ser negativo').optional(),
);
/** Inteiro opcional (campo vazio → omitido, a API aplica o valor por omissão). */
const optionalPct = z.preprocess(
  (v) => (v === null || v === '' ? undefined : typeof v === 'string' ? v.replace(',', '.') : v),
  z.coerce.number({ error: 'Indique um valor' }).min(0, 'Não pode ser negativo').max(100, 'Máximo 100%').optional(),
);

const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === null || v === '' ? undefined : v),
    z.coerce
      .number({ error: 'Indique um número' })
      .int('Número inteiro')
      .min(min, `Entre ${min} e ${max}`)
      .max(max, `Entre ${min} e ${max}`)
      .optional(),
  );

export const businessUnitSchema = z.object({
  code,
  name,
  nif: text(30),
  address: text(250),
  province: text(80),
  municipality: text(80),
  phone: text(30),
  email,
  currency: z.string().trim().length(3).optional(),
  requiresInternalTransferApproval: z.boolean(),
  // Remessas e Receção (só o Super Admin altera)
  blindReceiving: z.boolean(),
  allowSelfApproval: z.boolean(),
  requisitionStockVisible: z.boolean(),
  requisitionStockVisibleToOperators: z.boolean(),
  costVarianceAlertPct: optionalInt(0, 1000),
  minShelfLifeDays: optionalInt(0, 3650),
  transitAlertDays: optionalInt(1, 365),
  // Inventário, Ajustes e Devoluções (Fase 3)
  adjustmentAutoApproveLimit: optionalAmount,
  inventoryApprovalLimit: optionalAmount,
  inventoryTolerancePct: optionalInt(0, 100),
  returnApprovalLimit: optionalAmount,
  returnAutoApproveTransfers: z.boolean(),
  // Vendas (UC-S16)
  saleTaxRate: optionalPct,
  salePricesIncludeTax: z.boolean(),
});

/** UC-S01 A1 — O Administrador da UN só altera os contactos. */
export const businessUnitContactSchema = businessUnitSchema.pick({
  address: true,
  province: true,
  municipality: true,
  phone: true,
  email: true,
});

export const STOCK_POINT_TYPES = ['CENTRAL_WAREHOUSE', 'STORE', 'DEPOT', 'MOBILE_UNIT', 'OTHER'] as const;

export const stockPointSchema = z.object({
  businessUnitId: z.uuid('Escolha a Unidade de Negócio').optional(),
  code,
  name,
  type: z.enum(STOCK_POINT_TYPES, 'Escolha o tipo'),
  address: text(250),
  province: text(80),
  municipality: text(80),
  phone: text(30),
  email,
  sellable: z.boolean(),
  canSendTransfers: z.boolean(),
  canReceiveTransfers: z.boolean(),
  canReceiveFromSuppliers: z.boolean(),
});

export const ORG_ROLES = ['SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR', 'VIEWER'] as const;
export const PERMISSIONS = ['MANAGE_CATALOG', 'APPROVE_ADJUSTMENTS', 'VIEW_ALL_BUSINESS_UNITS', 'SELL'] as const;

export const userSchema = z
  .object({
    name,
    email: z.email('Email inválido').optional(),
    phone: text(30),
    role: z.enum(ORG_ROLES, 'Escolha o perfil'),
    businessUnitId: z.uuid().optional(),
    allStockPoints: z.boolean(),
    stockPointIds: z.array(z.uuid()),
    permissions: z.array(z.enum(PERMISSIONS)),
    extendedSessionTimeout: z.boolean(),
  })
  .refine((u) => u.role === 'SUPER_ADMIN' || !!u.businessUnitId, {
    path: ['businessUnitId'],
    message: 'Escolha a Unidade de Negócio',
  })
  .refine((u) => u.allStockPoints || u.stockPointIds.length > 0 || u.role === 'SUPER_ADMIN', {
    path: ['stockPointIds'],
    message: 'Escolha pelo menos um ponto de stock',
  });
