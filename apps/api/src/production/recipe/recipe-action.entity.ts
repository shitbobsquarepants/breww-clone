import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { RecipeStep } from './recipe-step.entity';

export enum ActionType {
  ADD_INGREDIENT = 'add_ingredient',
  ADD_WATER = 'add_water',
  CHECK = 'check',
  READING = 'reading',
  TEMP_CHANGE = 'temp_change',
  INSTRUCTION = 'instruction',
  NOTE = 'note',
}

@Entity('recipe_actions')
export class RecipeAction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  stepId!: string;

  @Column({ type: 'enum', enum: ActionType })
  type!: ActionType;

  @Column({ nullable: true })
  label!: string;

  @Column({ type: 'uuid', nullable: true })
  stockItemId!: string;

  @Column({ type: 'numeric', precision: 10, scale: 3, nullable: true })
  quantity!: number;

  @Column({ nullable: true })
  unit!: string;

  @Column({ type: 'numeric', precision: 4, scale: 1, nullable: true })
  alphaAcidPct!: number;

  @Column({ type: 'numeric', precision: 8, scale: 3, nullable: true })
  targetValue!: number;

  @ManyToOne(() => RecipeStep, (s) => s.actions, { onDelete: 'CASCADE' })
  step!: RecipeStep;
}
