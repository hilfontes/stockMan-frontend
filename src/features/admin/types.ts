import type { Permission, RecordStatus, Role, StockPointType, UserStatus } from '@/types/api';

export interface BusinessUnitRow {
  id: string;
  code: string;
  name: string;
  province: string | null;
  status: RecordStatus;
  stockPointCount: number;
  userCount: number;
  stockValue: number;
}

export interface BusinessUnit {
  id: string;
  code: string;
  name: string;
  nif: string | null;
  address: string | null;
  province: string | null;
  municipality: string | null;
  phone: string | null;
  email: string | null;
  managerUserId: string | null;
  currency: string;
  requiresInternalTransferApproval: boolean;
  /** Receção às cegas: a quantidade expedida fica oculta na conferência. */
  blindReceiving: boolean;
  /** O criador da remessa pode aprová-la. */
  allowSelfApproval: boolean;
  /** Gestores de outros pontos veem a quantidade em stock dos pontos desta UN nas requisições. */
  requisitionStockVisible: boolean;
  /** O mesmo para os Operadores de outros pontos. */
  requisitionStockVisibleToOperators: boolean;
  /** Variação de custo (%) na receção que exige aprovação. */
  costVarianceAlertPct: number;
  /** Validade mínima aceitável na receção (dias). */
  minShelfLifeDays: number;
  /** Dias em trânsito a partir dos quais a remessa gera alerta. */
  transitAlertDays: number;
  /** UC-S09 — ajustes de valor inferior são aplicados sem aprovação (0 = exige sempre). */
  adjustmentAutoApproveLimit: number;
  /** UC-S08 — regularização de inventário acima deste valor exige aprovação do Admin da UN. */
  inventoryApprovalLimit: number;
  /** UC-S08 — tolerância (%) acima da qual as diferenças de inventário são destacadas. */
  inventoryTolerancePct: number;
  /** UC-T10 — devolução a fornecedor acima deste valor exige aprovação. */
  returnApprovalLimit: number;
  /** UC-T10 — retorno à origem por dano ou engano dispensa aprovação. */
  returnAutoApproveTransfers: boolean;
  /** UC-S16 — IVA (%) nas vendas quando o produto não tem taxa própria. */
  saleTaxRate: number;
  /** UC-S16 — os preços de venda já incluem o IVA. */
  salePricesIncludeTax: boolean;
  status: RecordStatus;
}

export interface StockPointRow {
  id: string;
  code: string;
  name: string;
  type: StockPointType;
  businessUnitId: string;
  businessUnitName: string;
  province: string | null;
  municipality: string | null;
  responsibleName: string | null;
  status: RecordStatus;
  productCount: number;
  stockValue: number;
  lowStockCount: number;
}

export interface StockPoint {
  id: string;
  businessUnitId: string;
  code: string;
  name: string;
  type: StockPointType;
  address: string | null;
  province: string | null;
  municipality: string | null;
  phone: string | null;
  email: string | null;
  sellable: boolean;
  canSendTransfers: boolean;
  canReceiveTransfers: boolean;
  canReceiveFromSuppliers: boolean;
  status: RecordStatus;
}

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  businessUnitId: string | null;
  businessUnitName: string | null;
  allStockPoints: boolean;
  stockPointCount: number;
  lastLoginAt: string | null;
  /** Bloqueada por tentativas de login falhadas (UC-A04). */
  locked?: boolean;
  twoFactorEnabled?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: UserStatus;
  businessUnitId: string | null;
  allStockPoints: boolean;
  stockPointIds: string[];
  permissions: Permission[];
  lastLoginAt: string | null;
  /** "Utilizador em campo": timeout de inatividade alargado (UC-A03). */
  extendedSessionTimeout: boolean;
  lockedAt: string | null;
  lockedReason: string | null;
  twoFactorEnabled: boolean;
  activationUrl?: string;
}

export const STOCK_POINT_TYPE_LABELS: Record<StockPointType, string> = {
  CENTRAL_WAREHOUSE: 'Armazém central',
  STORE: 'Loja',
  DEPOT: 'Depósito',
  MOBILE_UNIT: 'Unidade móvel',
  OTHER: 'Outro',
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  PENDING_ACTIVATION: 'Por ativar',
  ACTIVE: 'Ativo',
  INACTIVE: 'Inativo',
};

export const PERMISSION_LABELS: Record<Permission, string> = {
  MANAGE_CATALOG: 'Gerir Catálogo',
  APPROVE_ADJUSTMENTS: 'Aprovar ajustes',
  VIEW_ALL_BUSINESS_UNITS: 'Ver todas as UN',
  SELL: 'Vender e faturar',
};
