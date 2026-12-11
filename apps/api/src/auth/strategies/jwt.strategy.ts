import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { ConfigService } from "@nestjs/config";
import { AuthContext } from "@breww/shared";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get("JWT_SECRET") || "change-me",
    });
  }

  async validate(payload: any): Promise<AuthContext> {
    return {
      tenantId: payload.tenantId,
      userId: payload.userId,
      userEmail: payload.userEmail,
      role: payload.role,
      permissions: [], // Resolved by RolesGuard
    };
  }
}