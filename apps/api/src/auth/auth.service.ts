import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { TenantUser } from "../tenants/tenant-user.entity";
import { TenantsService } from "../tenants/tenants.service";
import * as bcrypt from "bcryptjs";
import * as otplib from "otplib";

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(TenantUser)
    private userRepo: Repository<TenantUser>,
    private jwtService: JwtService,
    private config: ConfigService,
    private tenantsService: TenantsService,
  ) {}

  async validateUser(email: string, password: string): Promise<TenantUser | null> {
    const user = await this.userRepo.findOne({ where: { email }, relations: ["tenant"] });
    if (!user || !user.passwordHash) return null;

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) return null;

    return user;
  }

  async register(email: string, password: string, tenantName: string) {
    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing) throw new ConflictException("Cet email est déjà utilisé");

    // Utiliser le premier tenant existant ou en créer un nouveau
    let tenant = await this.tenantsService.findAll().then((ts) => ts[0]);
    if (!tenant) {
      const result = await this.tenantsService.createTenant({
        name: tenantName,
        ownerEmail: email,
        ownerPassword: password,
      });
      return result.owner;
    }

    const user = this.userRepo.create({
      email,
      passwordHash: await bcrypt.hash(password, 12),
      tenantId: tenant.id,
      role: "owner",
      isActive: true,
      emailVerified: true,
    });
    return this.userRepo.save(user);
  }

  async login(user: TenantUser) {
    const payload = {
      tenantId: user.tenantId,
      userId: user.id,
      userEmail: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get("JWT_REFRESH_SECRET") || "change-me-refresh",
      expiresIn: this.config.get("JWT_REFRESH_EXPIRES_IN") || "7d",
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        tenantId: user.tenantId,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.config.get("JWT_REFRESH_SECRET") || "change-me-refresh",
      });

      const user = await this.userRepo.findOne({ where: { id: payload.userId } });
      if (!user) throw new UnauthorizedException("User not found");

      return this.login(user);
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }
  }

  async enable2FA(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");

    const secret = otplib.authenticator.generateSecret();
    const otpauth = otplib.authenticator.keyuri(
      user.email,
      "Breww Clone",
      secret,
    );

    // Store secret temporarily (not yet enabled until verified)
    await this.userRepo.update(user.id, { totpSecret: secret });

    return { secret, otpauth };
  }

  async verify2FA(userId: string, token: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user || !user.totpSecret) throw new NotFoundException("2FA not setup");

    const isValid = otplib.authenticator.verify({
      token,
      secret: user.totpSecret,
    });

    if (!isValid) throw new UnauthorizedException("Invalid 2FA token");

    await this.userRepo.update(user.id, { twoFactorEnabled: true });
    return { success: true };
  }

  async validate2FA(userId: string, token: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user || !user.twoFactorEnabled) return true;

    const isValid = otplib.authenticator.verify({
      token,
      secret: user.totpSecret!,
    });

    if (!isValid) throw new UnauthorizedException("Invalid 2FA token");
    return true;
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user || !user.passwordHash) throw new NotFoundException("User not found");

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) throw new UnauthorizedException("Current password incorrect");

    const newHash = await bcrypt.hash(newPassword, 12);
    await this.userRepo.update(user.id, { passwordHash: newHash });
    return { success: true };
  }
}