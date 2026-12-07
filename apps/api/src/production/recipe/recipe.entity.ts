// apps/api/src/production/recipe/recipe.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { RecipeVersion } from './recipe-version.entity';

@Entity('recipes')
export class Recipe {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column({ nullable: true })
  style!: string;

  @Column({ type: 'numeric', precision: 6, scale: 2 })
  targetVolumeL!: number;          // volume cible final

  @Column({ type: 'numeric', precision: 6, scale: 2, default: 0 })
  expectedLossL!: number;          // pertes attendues

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  targetDiPlato!: number;

  @Column({ type: 'numeric', precision: 4, scale: 1, nullable: true })
  targetIbu!: number;

  @Column({ type: 'numeric', precision: 4, scale: 2, nullable: true })
  targetAbv!: number;

  @Column()
  tenantId!: string;

  @Column({ default: false })
  obsolete!: boolean;              // marquage obsolète (jamais delete si utilisée)

  @OneToMany(() => RecipeVersion, (v) => v.recipe)
  versions!: RecipeVersion[];
}