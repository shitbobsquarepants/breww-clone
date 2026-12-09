import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, from } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { DataSource } from 'typeorm';

@Injectable()
export class RLSInterceptor implements NestInterceptor {
  constructor(private dataSource: DataSource) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const tenantId = request.authContext?.tenantId;

    if (!tenantId) {
      return next.handle();
    }

    return from(
      this.dataSource.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId])
    ).pipe(
      switchMap(() => next.handle()),
    );
  }
}