export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'REJECT' | 'STOCK_MOVE' | 'INVOICE_CREATE' | 'PAYMENT_ALLOCATE' | 'CONTAINER_MOVE' | 'DUTY_CALCULATE' | 'BATCH_PACKAGE';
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
export interface AuditContext {
    tenantId: string;
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
}
