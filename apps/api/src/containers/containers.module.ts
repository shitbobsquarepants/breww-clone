import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Container } from './container.entity';
import { ContainerService } from './container.service';
import { ContainerController } from './container.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Container])],
  providers: [ContainerService],
  controllers: [ContainerController],
  exports: [ContainerService],
})
export class ContainerModule {}
