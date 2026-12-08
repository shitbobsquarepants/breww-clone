import { Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn, Index } from 'typeorm';

@Entity('recipe_settings')
@Index(['tenantId', 'kind'], { unique: true })
export class RecipeSetting {
  @PrimaryGeneratedColumn('uuid') declare id: string;
  @Column({ type: 'uuid' }) declare tenantId: string;
  @Column({ type: 'varchar', length: 40 }) declare kind: string;
  @Column({ type: 'jsonb', default: '[]' }) declare data: unknown[];
  @UpdateDateColumn() declare updatedAt: Date;
}
