/**
 * Tenant & RBAC types — Breww Clone
 */

export enum TenantRole {
  OWNER = 'owner',
  BREWER = 'brewer',
  SALES = 'sales',
  FINANCE = 'finance',
  DISTRIBUTION = 'distribution',
  TAPROOM = 'taproom',
}

export type TenantRoleValue = 'owner' | 'brewer' | 'sales' | 'finance' | 'distribution' | 'taproom';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  domain?: string | null;
  plan: 'starter' | 'professional' | 'enterprise';
  isActive: boolean;
  settings: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface TenantUser {
  id: string;
  tenantId: string;
  email: string;
  role: TenantRole;
  isActive: boolean;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthContext {
  tenantId: string;
  userId: string;
  userEmail: string;
  role: TenantRoleValue;
  permissions: string[];
}

/**
 * Permission mapping per role.
 * Each role has a set of base permissions.
 */
export const ROLE_PERMISSIONS: Record<TenantRole, string[]> = {
  [TenantRole.OWNER]: ['*'],
  [TenantRole.BREWER]: [
    'recipes.read', 'recipes.write',
    'batches.read', 'batches.write', 'batches.package',
    'vessels.read', 'vessels.write',
    'stock.read', 'stock.write',
    'maintenance.read', 'maintenance.write',
    'qa.read', 'qa.write',
  ],
  [TenantRole.SALES]: [
    'customers.read', 'customers.write',
    'orders.read', 'orders.write',
    'price-lists.read', 'price-lists.write',
    'leads.read', 'leads.write',
    'deals.read', 'deals.write',
  ],
  [TenantRole.FINANCE]: [
    'invoices.read', 'invoices.write',
    'payments.read', 'payments.write',
    'credit-notes.read', 'credit-notes.write',
    'duty.read', 'duty.write',
    'batch-cost.read',
    'reports.read',
  ],
  [TenantRole.DISTRIBUTION]: [
    'delivery-runs.read', 'delivery-runs.write',
    'deliveries.read', 'deliveries.write',
    'containers.read', 'containers.write',
    'containers.scan',
    'returns.read', 'returns.write',
  ],
  [TenantRole.TAPROOM]: [
    'orders.read', 'orders.write',
    'containers.read', 'containers.scan',
    'payments.read', 'payments.write',
  ],
};

export function getPermissionsForRole(role: TenantRoleValue): string[] {
  const roleEnum = Object.values(TenantRole).find(r => r === role);
  return roleEnum ? ROLE_PERMISSIONS[roleEnum as TenantRole] : [];
}

export function hasPermission(role: TenantRoleValue, permission: string): boolean {
  const roleEnum = Object.values(TenantRole).find(r => r === role);
  const perms = roleEnum ? ROLE_PERMISSIONS[roleEnum as TenantRole] : [];
  if (perms.includes('*')) return true;
  return perms.includes(permission);
}