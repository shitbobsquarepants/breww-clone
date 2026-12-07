import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, Unique } from 'typeorm';
import { RecipeVersion } from '../recipe.entity';
import { RecipeAction } from './recipe-action.entity';

export enum BrewPhase { MASH = 'mash', BOIL = 'boil', COLLECTION = 'collection', FERMENTATION = 'fermentation', CELLARING = 'cellaring' }

@Entity('recipe_steps')
@Unique(['versionId', 'position'])
export class RecipeStep {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  versionId!: string;

  @Column()
  position!: number;

  @Column({ type: 'enum', enum: BrewPhase })
  phase!: BrewPhase;

  @Column()
  name!: string;

  @Column({ nullable: true })
  durationMin!: number;

  @ManyToOne(() => RecipeVersion, (v) => v.steps, { onDelete: 'CASCADE' })
  version!: RecipeVersion;

  @OneToMany(() => RecipeAction, (a) => a.step, { cascade: true, orphanedRowAction: 'delete' })
  actions!: RecipeAction[];
}
