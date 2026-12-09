import { Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getPermissionsForRole, TenantRoleValue } from '@breww/shared';

@Injectable()
export class AuthContextMiddleware implements NestMiddleware {
  constructor(private config: ConfigService, private jwtService: JwtService) {}

  use(req: any, res: any, next: () => void) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const payload: any = this.jwtService.verify(token, {
          secret: this.config.get('JWT_SECRET') || 'change-me',
        });
        req.authContext = {
          tenantId: payload.tenantId,
          userId: payload.userId,
          userEmail: payload.userEmail,
          role: payload.role,
          permissions: getPermissionsForRole(payload.role as TenantRoleValue),
        };
        req.user = req.authContext;
      } catch {
        // Invalid/expired token — proceed without auth context
      }
    }
    next();
  }
}