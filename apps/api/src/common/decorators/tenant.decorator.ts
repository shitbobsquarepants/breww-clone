import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthContext } from '@breww/shared';

export const Tenant = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    const authContext: AuthContext = request.authContext;
    return authContext?.tenantId;
  },
);

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): AuthContext => {
    const request = ctx.switchToHttp().getRequest();
    return request.authContext;
  },
);