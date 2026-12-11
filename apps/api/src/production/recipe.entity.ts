import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from "typeorm";

export type RecipeStatus = "draft" | "active" | "obsolete" | "archived";

@Entity("recipes")
@Index(["tenantId", "slug"], { unique: true })
export class Recipe {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  @Index()
  declare tenantId: string;

  @Column({ type: "varchar", length: 255 })
  declare name: string;

  @Column({ type: "varchar", length: 100 })
  declare slug: string;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  @Column({ type: "varchar", length: 50, default: "draft" })
  declare status: RecipeStatus;

  @Column({ type: "int", default: 1 })
  declare version: number;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  declare recipeVolume: number | null;

  @Column({ type: "varchar", length: 20, nullable: true })
  declare recipeVolumeUnit: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  declare expectedLosses: number | null;

  @Column({ type: "varchar", length: 20, nullable: true })
  declare expectedLossesUnit: string | null;

  @Column({ type: "jsonb", default: "{}" })
  declare specifications: Record<string, unknown>;

  @Column({ type: "jsonb", default: "{}" })
  declare customCalculations: Record<string, unknown>;

  @Column({ type: "jsonb", default: "[]" })
  declare ingredients: Array<{
    materialId: string;
    materialName: string;
    quantity: number;
    unit: string;
    stage: string;
    timing: number;
  }>;

  @Column({ type: "jsonb", default: "[]" })
  declare steps: Array<{
    id: string;
    name: string;
    description: string | null;
    isPostBrew: boolean;
    actions: Array<{
      id: string;
      type:
        | "ingredient"
        | "water"
        | "check"
        | "temperature"
        | "density"
        | "ph"
        ;
      label: string;
      target: number | null;
      unit: string;
      accomplished: boolean;
      notes: string | null;
    }>;
    order: number;
  }>;

  @CreateDateColumn()
  declare createdAt: Date;

  @UpdateDateColumn()
  declare updatedAt: Date;

  @OneToMany(() => RecipeVersion, version => version.recipeId)
  declare versions: RecipeVersion[];
}

@Entity("recipe_versions")
export class RecipeVersion {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare recipeId: string;

  @Column({ type: "int" })
  declare version: number;

  @Column({ type: "jsonb", default: "[]" })
  declare ingredients: Array<{
    materialId: string;
    materialName: string;
    quantity: number;
    unit: string;
    stage: string;
    timing: number;
  }>;

  @Column({ type: "jsonb", default: "{}" })
  declare specifications: Record<string, unknown>;

  @Column({ type: "jsonb", default: "{}" })
  declare customCalculations: Record<string, unknown>;

  @Column({ type: "uuid" })
  declare createdBy: string;

  @CreateDateColumn()
  declare createdAt: Date;
}

@Entity("batches")
export class Batch {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  @Index()
  declare tenantId: string;

  @Column({ type: "uuid" })
  declare recipeId: string;

  @Column({ type: "varchar", length: 50 })
  declare name: string;

  @Column({ type: "varchar", length: 20 })
  declare status: "planned" | "brewing" | "fermenting" | "packaging" | "packaged" | "archived";

  @Column({ type: "uuid", nullable: true })
  declare vesselId: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  declare plannedVolume: number | null;

  @Column({ type: "varchar", length: 20, nullable: true })
  declare plannedVolumeUnit: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  declare actualVolume: number | null;

  @Column({ type: "varchar", length: 20, nullable: true })
  declare actualVolumeUnit: string | null;

  @Column({ type: "jsonb", default: "[]" })
  declare readings: Array<{
    type: "density" | "ph" | "temperature";
    value: number;
    unit: string;
    takenAt: string;
    takenBy: string;
    notes: string | null;
  }>;

  @Column({ type: "jsonb", default: "{}" })
  declare deviations: Array<{
    type: string;
    target: number;
    actual: number;
    severity: "info" | "warning" | "critical";
    notedAt: string;
  }>;

  @Column({ type: "jsonb", default: "{}" })
  declare brewSheet: Record<string, unknown>;

  @Column({ type: "timestamp", nullable: true })
  declare startedAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  declare plannedStartAt: Date | null;

  @Column({ type: "timestamp", nullable: true })
  declare finishedAt: Date | null;

  @CreateDateColumn()
  declare createdAt: Date;

  @UpdateDateColumn()
  declare updatedAt: Date;
}

@Entity("vessels")
export class Vessel {
  @Column({ type: "jsonb", default: [] })
  declare subVessels: { name: string; capacity: number }[];

  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  @Index()
  declare tenantId: string;

  @Column({ type: "varchar", length: 255 })
  declare name: string;

  @Column({ type: "varchar", length: 100 })
  declare type: "mash_tun" | "brew_kettle" | "fermenter" | "brite_tank" | "storage";

  @Column({ type: "decimal", precision: 10, scale: 2 })
  declare capacity: number;

  @Column({ type: "varchar", length: 20 })
  declare capacityUnit: string;

  @Column({ type: "varchar", length: 50, default: "available" })
  declare status: "available" | "occupied" | "maintenance" | "cleaning";

  @Column({ type: "jsonb", default: "{}" })
  declare location: Record<string, unknown>;

  @Column({ type: "timestamp", nullable: true })
  declare scheduledFrom: Date | null;

  @Column({ type: "timestamp", nullable: true })
  declare scheduledTo: Date | null;

  @CreateDateColumn()
  declare createdAt: Date;

  @UpdateDateColumn()
  declare updatedAt: Date;
}
