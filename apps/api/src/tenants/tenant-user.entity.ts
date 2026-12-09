import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Tenant } from './tenant.entity';
import { TenantRole } from '@breww/shared';
import type { TenantRoleValue } from '@breww/shared';

@Entity('tenant_users')
@Index(['tenantId', 'email'], { unique: true })
export class TenantUser {
  @PrimaryGeneratedColumn('uuid')
  declare id: string;

  @Column({ type: 'uuid' })
  @Index()
  declare tenantId: string;

  @Column({ type: 'varchar', length: 255 })
  declare email: string;

  @Column({ type: 'varchar', length: 50 })
  declare role: TenantRoleValue;

  @Column({ type: 'boolean', default: true })
  declare isActive: boolean;

  @Column({ type: 'boolean', default: false })
  declare emailVerified: boolean;

  @Column({ type: 'boolean', default: false })
  declare twoFactorEnabled: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  declare passwordHash: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  declare totpSecret: string | null;

  @CreateDateColumn()
  declare createdAt: Date;

  @UpdateDateColumn()
  declare updatedAt: Date;

  @ManyToOne(() => Tenant)
  @JoinColumn({ name: 'tenantId' })
  declare tenant: Tenant;
}