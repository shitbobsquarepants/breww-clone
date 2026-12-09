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

  async execute(tenantId: string, query: BrewwqlQueryDto) {
    const { resource, filters, sort, pagination } = query;
    // Pagination bornée : page >= 1, 1 <= limit <= 100
    const limit = Math.min(Math.max(Math.floor(Number(pagination?.limit)) || 10, 1), 100);
    const page = Math.max(Math.floor(Number(pagination?.page)) || 1, 1);
    const skip = (page - 1) * limit;
    const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

    let results: any[] = [];

    switch (resource) {
      case 'recipes': {
        const where: any = { tenantId };
        if (filters) {
          if (str(filters.status)) where.status = filters.status;
          if (str(filters.name)) where.name = filters.name;
          if (str(filters.slug)) where.slug = filters.slug;
        }
        results = await this.recipeRepo.find({ where, take: limit, skip });
        break;
      }
      case 'batches': {
        const where: any = { tenantId };
        if (filters) {
          if (str(filters.status)) where.status = filters.status;
          if (str(filters.name)) where.name = filters.name;
        }
        results = await this.batchRepo.find({ where, take: limit, skip });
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