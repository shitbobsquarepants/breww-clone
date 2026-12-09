import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Recipe } from '../production/recipe.entity';
import { Batch } from '../production/recipe.entity';
import { BrewwqlQueryDto } from './brewwql.dto';

@Injectable()
export class BrewwqlService {
  constructor(
    @InjectRepository(Recipe) private recipeRepo: Repository<Recipe>,
    @InjectRepository(Batch) private batchRepo: Repository<Batch>,
    private dataSource: DataSource,
  ) {}

  async execute(query: BrewwqlQueryDto) {
    const { resource, filters, sort, pagination } = query;

    let results: any[] = [];

    switch (resource) {
      case 'recipes': {
        const where: any = {};
        if (filters) {
          if (filters.status) where.status = filters.status;
          if (filters.name) where.name = filters.name;
          if (filters.slug) where.slug = filters.slug;
        }
        results = await this.recipeRepo.find({ where, take: pagination?.limit ?? 10, skip: (pagination?.page ?? 1 - 1) * (pagination?.limit ?? 10) });
        break;
      }
      case 'batches': {
        const where: any = {};
        if (filters) {
          if (filters.status) where.status = filters.status;
          if (filters.name) where.name = filters.name;
        }
        results = await this.batchRepo.find({ where, take: pagination?.limit ?? 10, skip: (pagination?.page ?? 1 - 1) * (pagination?.limit ?? 10) });
        break;
      }
      case 'containers': {
        // Containers not directly imported; placeholder
        results = [];
        break;
      }
      case 'customers': {
        // Customers not directly imported; placeholder
        results = [];
        break;
      }
      default:
        throw new NotFoundException(`Resource '${resource}' not supported in BrewwQL`);
    }

    // Simple sorting placeholder
    if (sort) {
      // Could implement orderBy here
    }

    return {
      resource,
      results,
      total: results.length,
      filtersApplied: Object.keys(filters || {}),
    };
  }
}