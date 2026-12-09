import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ValidationPipe } from '@nestjs/common';
import { TenantRoleValue, getPermissionsForRole } from '@breww/shared';
import helmet from 'helmet';
import cors from 'cors';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'error', 'warn', 'debug'] });
  const config = app.get(ConfigService);
  const jwtService = app.get(JwtService);

  app.use(helmet());
  app.use(cors({
    origin: config.get('CORS_ORIGIN') || 'http://localhost:3000',
    credentials: true,
  }));

  // Validate JWT and set authContext for guards/interceptors
  app.use((req: any, res: any, next: () => void) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const payload: any = jwtService.verify(token, {
          secret: config.get('JWT_SECRET') || 'change-me',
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
  });

  app.setGlobalPrefix(config.get('API_PREFIX') || '/api/v1');
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }));

  await app.listen(config.get('PORT') || 3001);
  console.log(`🚀 Breww API running on port ${config.get('PORT') || 3001}`);
}

bootstrap();