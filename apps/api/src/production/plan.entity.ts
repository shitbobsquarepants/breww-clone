import { Entity, PrimaryGeneratedColumn, Column, Index } from 'typeorm';

@Entity('production_plans')
@Index(['tenantId', 'kind', 'plannedAt'])
export class ProductionPlan {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) declare tenantId: string;
  @Column({ type: 'varchar' }) declare kind: 'transfer' | 'packaging';
  @Column({ type: 'uuid' }) declare batchId: string;
  @Column({ type: 'uuid', nullable: true }) declare vesselId: string | null;
  @Column({ type: 'timestamptz' }) declare plannedAt: Date;
  @Column({ type: 'float', nullable: true }) declare volume: number | null;
  @Column({ type: 'boolean', default: false }) declare approved: boolean;
  @Column({ type: 'varchar', default: 'planned' }) declare status: 'planned' | 'processing' | 'done';
}
