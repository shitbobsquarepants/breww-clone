import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LocalAuthGuard } from "./guards/local-auth.guard";
import { AuthGuard } from "../common/guards/auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { AllowAnon } from "../common/decorators/roles.decorator";
import { TenantRole } from "@breww/shared";

@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post("login")
  @AllowAnon()
  @UseGuards(LocalAuthGuard)
  async login(@Request() req: any) {
    return this.authService.login(req.user);
  }

  @Post("register")
  @AllowAnon()
  async register(
    @Body() body: { email: string; password: string; tenantName: string },
  ) {
    return this.authService.register(body.email, body.password, body.tenantName);
  }

  @Post("refresh")
  @AllowAnon()
  async refresh(@Body() body: { refreshToken: string }) {
    return this.authService.refresh(body.refreshToken);
  }

  @Post("2fa/enable")
  @UseGuards(AuthGuard)
  async enable2FA(@Request() req: any) {
    return this.authService.enable2FA(req.user.userId);
  }

  @Post("2fa/verify")
  @UseGuards(AuthGuard)
  async verify2FA(
    @Request() req: any,
    @Body() body: { token: string },
  ) {
    return this.authService.verify2FA(req.user.userId, body.token);
  }

  @Post("2fa/validate")
  @UseGuards(AuthGuard)
  async validate2FA(
    @Request() req: any,
    @Body() body: { token: string },
  ) {
    return this.authService.validate2FA(req.user.userId, body.token);
  }

  @Post("change-password")
  @UseGuards(AuthGuard)
  async changePassword(
    @Request() req: any,
    @Body() body: { currentPassword: string; newPassword: string },
  ) {
    return this.authService.changePassword(
      req.user.userId,
      body.currentPassword,
      body.newPassword,
    );
  }

  @Get("me")
  @UseGuards(AuthGuard)
  async me(@Request() req: any) {
    return req.user;
  }
}