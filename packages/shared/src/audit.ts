/**
 * Audit log types — Breww Clone
 * Immutable append-only audit trail for all financial and stock writes.
 */

export type AuditAction =
  | 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'REJECT'
  | 'STOCK_MOVE' | 'INVOICE_CREATE' | 'PAYMENT_ALLOCATE'
  | 'CONTAINER_MOVE' | 'DUTY_CALCULATE' | 'BATCH_PACKAGE';

export interface AuditLogEntry {
  id: string;
  tenantId: string;
  userId?: string;
  entityType: string;
  entityId: string;
  action: AuditAction;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  createdAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Audit context captured during request processing.
 */
export interface AuditContext {
  tenantId: string;
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
}