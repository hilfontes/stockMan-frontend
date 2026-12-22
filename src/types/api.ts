export type Role = 'PLATFORM_ADMIN' | 'SUPER_ADMIN' | 'BU_ADMIN' | 'STOCK_MANAGER' | 'WAREHOUSE_OPERATOR' | 'VIEWER';
export type Permission = 'MANAGE_CATALOG' | 'APPROVE_ADJUSTMENTS' | 'VIEW_ALL_BUSINESS_UNITS' | 'SELL';
export type RecordStatus = 'ACTIVE' | 'INACTIVE';
export type UserStatus = 'PENDING_ACTIVATION' | 'ACTIVE' | 'INACTIVE';
export type ThemePreference = 'system' | 'light' | 'dark';
export type StockPointType = 'CENTRAL_WAREHOUSE' | 'STORE' | 'DEPOT' | 'MOBILE_UNIT' | 'OTHER';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SessionStockPoint {
  id: string;
  code: string;
  name: string;
  type: StockPointType;
}

export interface SessionBusinessUnit {
  id: string;
  code: string;
  name: string;
  stockPoints: SessionStockPoint[];
}

export interface Session {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    permissions: Permission[];
    locale: string;
    theme: ThemePreference;
  };
  organization: { id: string; code: string; name: string; hasLogo: boolean; currency: string } | null;
  businessUnits: SessionBusinessUnit[];
  /** UC-A03 — sessão atual e limites de inatividade */
  security: { sessionId: string | null; idleMinutes: number; warningMinutes: number };
}
