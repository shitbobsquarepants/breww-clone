import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { ValidationPipe, ExceptionFilter, ArgumentsHost } from "@nestjs/common";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import { AuthContextMiddleware } from "./common/middleware/auth-context.middleware";
import helmet from "helmet";
import cors from "cors";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ["log", "error", "warn", "debug"] });
  const config = app.get(ConfigService);

  app.use(helmet());
  app.use(cors({
    origin: config.get("CORS_ORIGIN") || "http://localhost:3000",
    credentials: true,
  }));

  // Single auth circuit: validate JWT and set authContext for guards/interceptors
  const authMiddleware = new AuthContextMiddleware(app.get(ConfigService), app.get(JwtService));
  app.use((req: any, res: any, next: () => void) => authMiddleware.use(req, res, next));

  app.setGlobalPrefix(config.get("API_PREFIX") || "/api/v1");
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }));

  // Global exception filter to ensure consistent error format
  app.useGlobalFilters(new HttpExceptionFilter());

  await app.listen(config.get("PORT") || 3001);
  console.log(`🚀 Breww API running on port ${config.get("PORT") || 3001}`);
}

bootstrap();