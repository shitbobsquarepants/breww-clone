import { Injectable, NestMiddleware } from '@nestjs/common';

@Injectable()
export class AuthContextMiddleware implements NestMiddleware {
  use(req: any, res: any, next: () => void) {
    // Passport attaches the validated user to req.user
    // We expose it as req.authContext for guards/interceptors
    req.authContext = req.user;
    next();
  }
}