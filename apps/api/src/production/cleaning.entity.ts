import { Entity, PrimaryGeneratedColumn, Column, Index } from 'typeorm';

@Entity('cleaning_processes')
@Index(['tenantId'])
export class CleaningProcess {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) declare tenantId: string;
  @Column({ type: 'varchar', length: 120 }) declare name: string;
  @Column({ type: 'uuid' }) declare vesselId: string;
  @Column({ type: 'int' }) declare everyDays: number;
  @Column({ type: 'text', default: '' }) declare instructions: string;
  @Column({ type: 'timestamptz' }) declare nextDueAt: Date;
  @Column({ type: 'jsonb', default: [] }) declare records: { at: string; by: string; notes: string }[];
}
