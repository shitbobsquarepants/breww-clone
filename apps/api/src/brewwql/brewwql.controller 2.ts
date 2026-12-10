import {
  Controller,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { BrewwqlService } from './brewwql.service';
import { BrewwqlQueryDto } from './brewwql.dto';
import { Tenant } from '../common/decorators/tenant.decorator';

@Controller('brewwql')
export class BrewwqlController {
  constructor(private readonly brewwqlService: BrewwqlService) {}

  @Post('query')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async query(@Tenant() tenantId: string, @Body() query: BrewwqlQueryDto) {
    return this.brewwqlService.execute(tenantId, query);
  }
}