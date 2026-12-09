import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Recipe, Batch } from '../production/recipe.entity';
import { BrewwqlService } from './brewwql.service';
import { BrewwqlController } from './brewwql.controller';

import { BrewwqlQueryDto } from './brewwql.dto';

@Module({
  imports: [TypeOrmModule.forFeature([Recipe, Batch])],
  controllers: [BrewwqlController],
  providers: [BrewwqlService],
  exports: [BrewwqlService],
})
export class BrewwqlModule {}
