import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  BeforeInsert,
} from "typeorm";
import { Tenant as TenantType } from "@breww/shared";

@Entity("tenants")
export class Tenant implements TenantType {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "varchar", length: 255 })
  declare name: string;

  @Column({ type: "varchar", length: 100, unique: true })
  declare slug: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  declare domain: string | null;

  @Column({ type: "varchar", length: 50, default: "starter" })
  declare plan: "starter" | "professional" | "enterprise";

  @Column({ type: "boolean", default: true })
  declare isActive: boolean;

  @Column({ type: "jsonb", default: "{}" })
  declare settings: Record<string, unknown>;

  @CreateDateColumn()
  declare createdAt: Date;

  @UpdateDateColumn()
  declare updatedAt: Date;

  @BeforeInsert()
  generateSlug() {
    if (!this.slug && this.name) {
      this.slug = this.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    }
  }
}