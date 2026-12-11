import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY, PERMISSIONS_KEY } from "../decorators/roles.decorator";
import { hasPermission, TenantRole, TenantRoleValue } from "@breww/shared";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<TenantRoleValue[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const permissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!roles && !permissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authContext: { role: TenantRoleValue } = request.authContext;

    if (!authContext) {
      throw new ForbiddenException("No authentication context");
    }

    if (roles && !roles.includes(authContext.role)) {
      throw new ForbiddenException("Insufficient role");
    }

    if (permissions) {
      const missing = permissions.filter(p => !hasPermission(authContext.role, p));
      if (missing.length > 0) {
        throw new ForbiddenException(`Missing permissions: ${missing.join(", ")}`);
      }
    }

    return true;
  }
}