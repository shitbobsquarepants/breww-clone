import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

const numeric = { to: (v: number | null) => v, from: (v: string | null) => (v == null ? v : Number(v)) };

/** Coût de production d'un brassin, calculé depuis les consommations réelles du brassage (FIFO stock). */
@Entity('finance_batch_costs')
@Index(['tenantId', 'batchId'], { unique: true })
export class BatchCost {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) @Index() declare tenantId: string;
  @Column({ type: 'uuid' }) declare batchId: string;
  @Column({ type: 'jsonb', default: '[]' }) declare breakdown: Array<{ stockItemId: string; name: string; quantity: number; unit: string; cost: number }>;
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: numeric }) declare ingredientsCost: number;
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: numeric }) declare dutyCost: number;
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: numeric }) declare totalCost: number;
  @Column({ type: 'decimal', precision: 12, scale: 3, nullable: true, transformer: numeric }) declare plannedVolume: number | null;
  @Column({ type: 'varchar', length: 20, nullable: true }) declare volumeUnit: string | null;
  @Column({ type: 'decimal', precision: 14, scale: 4, nullable: true, transformer: numeric }) declare costPerHl: number | null;
  @Column({ type: 'timestamptz' }) declare computedAt: Date;
  @CreateDateColumn() declare createdAt: Date;
  @UpdateDateColumn() declare updatedAt: Date;
}

/** Instantané daté de la valeur du stock (pour la clôture comptable). */
@Entity('finance_stock_valuations')
@Index(['tenantId', 'takenAt'])
export class StockValuationSnapshot {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) @Index() declare tenantId: string;
  @Column({ type: 'jsonb', default: '[]' }) declare items: Array<{ stockItemId: string; name: string; quantity: number; unit: string; value: number }>;
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: numeric }) declare totalValue: number;
  @Column({ type: 'timestamptz' }) declare takenAt: Date;
  @CreateDateColumn() declare createdAt: Date;
}
