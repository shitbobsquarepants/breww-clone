import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Container } from './container.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Container])],
  providers: [],
  controllers: [],
  exports: [TypeOrmModule.forFeature([Container])],
})
export class ContainerModule {}
export const ContainerProvider = {
  provide: 'ContainerService',
  useValue: {},
};