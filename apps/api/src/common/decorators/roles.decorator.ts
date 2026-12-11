import { SetMetadata } from "@nestjs/common";
import { TenantRole } from "@breww/shared";

export const ROLES_KEY = "roles";
export const Roles = (...roles: TenantRole[]) => SetMetadata(ROLES_KEY, roles);

export const PERMISSIONS_KEY = "permissions";
export const Permissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);

export const ALLOW_ANON_KEY = "allow-anon";
export const AllowAnon = () => SetMetadata(ALLOW_ANON_KEY, true);