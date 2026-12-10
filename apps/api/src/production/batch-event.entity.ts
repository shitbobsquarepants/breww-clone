import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('batch_events')
@Index(['tenantId', 'batchId'])
export class BatchEvent {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) declare tenantId: string;
  @Column({ type: 'uuid' }) declare batchId: string;
  @Column({ type: 'varchar', length: 60 }) declare type: string;
  @Column({ type: 'varchar', nullable: true }) declare actorId: string | null;
  @Column({ type: 'varchar' }) declare summary: string;
  @CreateDateColumn({ type: 'timestamptz' }) declare occurredAt: Date;
}
