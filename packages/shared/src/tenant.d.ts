export type TenantRole = 'owner' | 'brewer' | 'sales' | 'finance' | 'distribution' | 'taproom';
export interface Tenant {
    id: string;
    name: string;
    slug: string;
    domain?: string;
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
    role: TenantRole;
    permissions: string[];
}
export declare const ROLE_PERMISSIONS: Record<TenantRole, string[]>;
export declare function getPermissionsForRole(role: TenantRole): string[];
export declare function hasPermission(role: TenantRole, permission: string): boolean;
