import type { Permission, Role } from '@/types/api';
import { ROUTES } from './routes';

export type NavIcon =
  | 'dashboard' | 'stock-points' | 'stock' | 'replenishment' | 'transfers' | 'requisitions' | 'receiving'
  | 'inventory' | 'adjustments' | 'expiry' | 'returns' | 'movements' | 'categories' | 'products'
  | 'suppliers' | 'reports' | 'business-units' | 'users' | 'settings' | 'audit' | 'organizations'
  | 'sessions' | 'mail' | 'sales';

export type NavBadgeKey = 'replenishment' | 'transfers' | 'requisitions' | 'expiry';

export interface NavItem {
  label: string;
  href: string;
  icon: NavIcon;
  roles: readonly Role[];
  badge?: NavBadgeKey;
  /** Permissão adicional exigida (o Super Admin vê sempre) */
  permission?: Permission;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

const ORG: readonly Role[] = ['SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR', 'VIEWER'];
const OPERATIONS: readonly Role[] = ['SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER', 'WAREHOUSE_OPERATOR'];
const MANAGERS: readonly Role[] = ['SUPER_ADMIN', 'BU_ADMIN', 'STOCK_MANAGER'];
const ADMINS: readonly Role[] = ['SUPER_ADMIN', 'BU_ADMIN'];

/** Menu lateral (00-visao-geral, ponto 4). Itens sem permissão não são apresentados. */
export const NAVIGATION: NavSection[] = [
  {
    title: 'Geral',
    items: [
      { label: 'Dashboard', href: ROUTES.dashboard, icon: 'dashboard', roles: ORG },
      { label: 'Pontos de Stock', href: ROUTES.stockPoints, icon: 'stock-points', roles: ORG },
    ],
  },
  {
    title: 'Inventário',
    items: [
      { label: 'Stock', href: ROUTES.stock, icon: 'stock', roles: ORG },
      { label: 'Reposição', href: ROUTES.replenishment, icon: 'replenishment', roles: MANAGERS, badge: 'replenishment' },
      { label: 'Remessas', href: ROUTES.transfers, icon: 'transfers', roles: ORG, badge: 'transfers' },
      { label: 'Requisições', href: ROUTES.requisitions, icon: 'requisitions', roles: OPERATIONS, badge: 'requisitions' },
      { label: 'Receção de Stock', href: ROUTES.receiving, icon: 'receiving', roles: OPERATIONS },
      { label: 'Inventário', href: ROUTES.inventory, icon: 'inventory', roles: OPERATIONS },
      { label: 'Ajustes e Quebras', href: ROUTES.adjustments, icon: 'adjustments', roles: MANAGERS },
      { label: 'Validades', href: ROUTES.expiry, icon: 'expiry', roles: ORG, badge: 'expiry' },
      { label: 'Devoluções', href: ROUTES.returns, icon: 'returns', roles: OPERATIONS },
      { label: 'Movimentos', href: ROUTES.movements, icon: 'movements', roles: ORG },
    ],
  },
  {
    title: 'Vendas',
    items: [{ label: 'Vendas', href: ROUTES.sales, icon: 'sales', roles: OPERATIONS, permission: 'SELL' }],
  },
  {
    title: 'Catálogo',
    items: [
      { label: 'Categorias', href: ROUTES.categories, icon: 'categories', roles: ORG },
      { label: 'Produtos', href: ROUTES.products.list, icon: 'products', roles: ORG },
      { label: 'Fornecedores', href: ROUTES.suppliers, icon: 'suppliers', roles: ORG },
    ],
  },
  {
    title: 'Relatórios',
    items: [{ label: 'Relatórios', href: ROUTES.reports, icon: 'reports', roles: ORG }],
  },
  {
    title: 'Administração',
    items: [
      { label: 'Unidades de Negócio', href: ROUTES.businessUnits, icon: 'business-units', roles: ADMINS },
      { label: 'Utilizadores e Perfis', href: ROUTES.users, icon: 'users', roles: ADMINS },
      { label: 'Configurações', href: ROUTES.settings, icon: 'settings', roles: ['SUPER_ADMIN'] },
      { label: 'Sessões Ativas', href: ROUTES.sessions, icon: 'sessions', roles: ADMINS },
      { label: 'Auditoria', href: ROUTES.audit, icon: 'audit', roles: ['SUPER_ADMIN', 'BU_ADMIN', 'VIEWER'] },
    ],
  },
  {
    title: 'Plataforma',
    items: [
      { label: 'Organizações', href: ROUTES.platform.organizations, icon: 'organizations', roles: ['PLATFORM_ADMIN'] },
      { label: 'Super Admins de UN', href: ROUTES.platform.superAdmins, icon: 'users', roles: ['PLATFORM_ADMIN'] },
      { label: 'Sessões Ativas', href: ROUTES.platform.sessions, icon: 'sessions', roles: ['PLATFORM_ADMIN'] },
      { label: 'Auditoria da Plataforma', href: ROUTES.platform.audit, icon: 'audit', roles: ['PLATFORM_ADMIN'] },
      { label: 'Emails Enviados', href: ROUTES.platform.emails, icon: 'mail', roles: ['PLATFORM_ADMIN'] },
      { label: 'Configurações', href: ROUTES.platform.settings, icon: 'settings', roles: ['PLATFORM_ADMIN'] },
    ],
  },
];

export function navigationFor(role: Role, permissions: readonly Permission[] = []): NavSection[] {
  return NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => item.roles.includes(role) && (!item.permission || role === 'SUPER_ADMIN' || permissions.includes(item.permission)),
    ),
  })).filter((section) => section.items.length > 0);
}

export const ROLE_LABELS: Record<Role, string> = {
  PLATFORM_ADMIN: 'Administrador da Plataforma',
  SUPER_ADMIN: 'Super Admin de UN',
  BU_ADMIN: 'Administrador da UN',
  STOCK_MANAGER: 'Gestor de Stock',
  WAREHOUSE_OPERATOR: 'Operador de Armazém',
  VIEWER: 'Consulta / Auditor',
};
