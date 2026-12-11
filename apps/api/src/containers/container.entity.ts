import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";

export type ContainerStatus = "available" | "in-use" | "cleaned" | "maintenance" | "lost";

@Entity("containers")
@Index(["tenantId", "status"])
export class Container {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  @Index()
  declare tenantId: string;

  @Column({ type: "varchar", length: 255 })
  declare name: string;

  @Column({ type: "varchar", length: 100 })
  declare type: "keg" | "cask" | "keg-standard" | "cask-standard" | "custom";

  @Column({ type: "decimal", precision: 10, scale: 2 })
  declare capacity: number;

  @Column({ type: "varchar", length: 20 })
  declare capacityUnit: string;

  @Column({ type: "varchar", length: 50, default: "available" })
  declare status: ContainerStatus;

  @Column({ type: "jsonb", default: "{}" })
  declare location: Record<string, unknown>;

  @Column({ type: "jsonb", default: "{}" })
  declare metadata: Record<string, unknown>; // QR data, RFID tags, etc.

  @Column({ type: "timestamp", nullable: true })
  declare lastScannedAt: Date | null;

  @Column({ type: "timestamp", nullable: true })
  declare purchasedAt: Date | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  declare rfidTag: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  declare qrCode: string | null;

  @Column({ type: "timestamp", nullable: true })
  declare createdAt: Date;

  @Column({ type: "timestamp", nullable: true })
  declare updatedAt: Date;
}