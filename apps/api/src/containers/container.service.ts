import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Container } from './container.entity';

@Injectable()
export class ContainerService {
  constructor(
    @InjectRepository(Container)
    private containerRepository: Repository<Container>,
    private dataSource: DataSource,
  ) {}

  async findAll(tenantId: string, status?: string) {
    const where: any = { tenantId };
    if (status) where.status = status;
    return this.containerRepository.find({ where });
  }

  async findOne(id: string, tenantId: string) {
    const container = await this.containerRepository.findOne({
      where: { id, tenantId },
    });
    if (!container) throw new NotFoundException('Container not found');
    return container;
  }

  async create(tenantId: string, data: {
    name: string;
    type: 'keg' | 'cask' | 'keg-standard' | 'cask-standard' | 'custom';
    capacity: number;
    capacityUnit: string;
  }) {
    const container = this.containerRepository.create({
      tenantId,
      ...data,
      status: 'available',
    });
    return this.containerRepository.save(container);
  }

  async scanContainer(id: string, tenantId: string, notes?: string) {
    const container = await this.findOne(id, tenantId);
    container.lastScannedAt = new Date();
    if (notes) container.metadata = { ...container.metadata, notes };
    return this.containerRepository.save(container);
  }

  async changeStatus(id: string, tenantId: string, status: string) {
    const container = await this.findOne(id, tenantId);
    container.status = status as 'available' | 'in-use' | 'cleaned' | 'maintenance' | 'lost';
    return this.containerRepository.save(container);
  }
}