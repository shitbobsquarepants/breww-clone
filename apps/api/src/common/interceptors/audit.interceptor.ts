import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditLogEntry } from '@breww/shared';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const authContext = request.authContext;

    return next.handle().pipe(
      tap(() => {
        // Audit logging is handled at the service/repository level
        // This interceptor can be extended to capture request/response metadata
      }),
    );
  }
}