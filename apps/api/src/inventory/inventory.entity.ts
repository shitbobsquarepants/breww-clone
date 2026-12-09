import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

const numeric = { to: (v: number | null) => v, from: (v: string | null) => (v == null ? v : Number(v)) };

@Entity('stock_suppliers')
export class Supplier {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) @Index() declare tenantId: string;
  @Column({ type: 'varchar', length: 255 }) declare name: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) declare email: string | null;
  @Column({ type: 'varchar', length: 60, nullable: true }) declare phone: string | null;
  @Column({ type: 'text', nullable: true }) declare notes: string | null;
  @CreateDateColumn() declare createdAt: Date;
}

@Entity('stock_locations')
export class StockLocation {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) @Index() declare tenantId: string;
  @Column({ type: 'varchar', length: 120 }) declare name: string;
}

@Entity('stock_items')
@Index(['tenantId', 'name'], { unique: true })
export class StockItem {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) @Index() declare tenantId: string;
  @Column({ type: 'varchar', length: 255 }) declare name: string;
  /** ingredient | packaging | cleaning | other */
  @Column({ type: 'varchar', length: 30, default: 'ingredient' }) declare type: string;
  /** malt | hop | yeast | adjunct | other */
  @Column({ type: 'varchar', length: 30, nullable: true }) declare subType: string | null;
  @Column({ type: 'varchar', length: 20 }) declare unit: string;
  @Column({ type: 'boolean', default: false }) declare batchTracked: boolean;
  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true, transformer: numeric }) declare reorderLevel: number | null;
  @Column({ type: 'decimal', precision: 12, scale: 4, default: 0, transformer: numeric }) declare costPerUnit: number;
  @Column({ type: 'varchar', length: 80, nullable: true }) declare sku: string | null;
  @Column({ type: 'uuid', nullable: true }) declare supplierId: string | null;
  @Column({ type: 'boolean', default: false }) declare obsolete: boolean;
  @Column({ type: 'text', nullable: true }) declare notes: string | null;
  @CreateDateColumn() declare createdAt: Date;
  @UpdateDateColumn() declare updatedAt: Date;
}

@Entity('stock_batches')
export class StockBatch {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) @Index() declare tenantId: string;
  @Column({ type: 'uuid' }) @Index() declare stockItemId: string;
  @Column({ type: 'varchar', length: 80, nullable: true }) declare batchCode: string | null;
  @Column({ type: 'uuid', nullable: true }) declare locationId: string | null;
  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: numeric }) declare quantity: number;
  @Column({ type: 'decimal', precision: 12, scale: 4, default: 0, transformer: numeric }) declare costPerUnit: number;
  @Column({ type: 'date', nullable: true }) declare expiryDate: string | null;
  @Column({ type: 'uuid', nullable: true }) declare receiptId: string | null;
  @CreateDateColumn() declare createdAt: Date;
}

@Entity('stock_movements')
export class StockMovement {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) @Index() declare tenantId: string;
  @Column({ type: 'uuid' }) @Index() declare stockItemId: string;
  @Column({ type: 'uuid', nullable: true }) declare batchId: string | null;
  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: numeric }) declare delta: number;
  /** receipt | adjustment | consumption */
  @Column({ type: 'varchar', length: 20 }) declare kind: string;
  @Column({ type: 'text', nullable: true }) declare reason: string | null;
  @Column({ type: 'uuid', nullable: true }) declare userId: string | null;
  /** Brassin à l'origine du mouvement (consommation / annulation) */
  @Column({ type: 'uuid', nullable: true }) declare brewBatchId: string | null;
  @CreateDateColumn() declare createdAt: Date;
}

@Entity('inventory_receipts')
export class InventoryReceipt {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) @Index() declare tenantId: string;
  @Column({ type: 'varchar', length: 80, nullable: true }) declare reference: string | null;
  @Column({ type: 'uuid', nullable: true }) declare supplierId: string | null;
  @Column({ type: 'uuid', nullable: true }) declare locationId: string | null;
  @Column({ type: 'date' }) declare receivedAt: string;
  @Column({ type: 'varchar', length: 30, default: 'added_to_stock' }) declare status: string;
  @Column({ type: 'text', nullable: true }) declare notes: string | null;
  @Column({ type: 'jsonb', default: '[]' }) declare lines: Array<{ stockItemId: string; quantity: number; costPerUnit: number; batchCode?: string | null; expiryDate?: string | null }>;
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: numeric }) declare totalCost: number;
  @CreateDateColumn() declare createdAt: Date;
}
