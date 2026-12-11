import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { TenantUser } from "../tenants/tenant-user.entity";

export type CustomerStatus = "active" | "inactive" | "pending" | "suspended";

@Entity("customers")
@Index(["tenantId", "email"], { unique: true })
export class Customer {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  @Index()
  declare tenantId: string;

  @Column({ type: "uuid", nullable: true })
  declare parentCustomerId: string | null;

  @Column({ type: "varchar", length: 255 })
  declare name: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  declare slug: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  declare email: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  declare phone: string | null;

  @Column({ type: "boolean", default: true })
  declare isActive: boolean;

  @Column({ type: "boolean", default: false })
  declare isMotherCompany: boolean;

  @Column({ type: "jsonb", default: "{}" })
  declare settings: Record<string, unknown>;

  @CreateDateColumn()
  declare createdAt: Date;

  @UpdateDateColumn()
  declare updatedAt: Date;

  @Column({ type: "uuid", nullable: true })
  @Index()
  declare createdBy: string | null;

  @ManyToOne(() => Customer, { nullable: true })
  @JoinColumn({ name: "parentCustomerId" })
  declare parentCustomer: Customer | null;

  @ManyToOne(() => TenantUser)
  @JoinColumn({ name: "createdBy" })
  declare createdByUser: TenantUser;
}