import {
  Controller,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { BrewwqlService } from './brewwql.service';
import { BrewwqlQueryDto } from './brewwql.dto';

@Controller('brewwql')
export class BrewwqlController {
  constructor(private readonly brewwqlService: BrewwqlService) {}

  @Post('query')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async query(@Body() query: BrewwqlQueryDto) {
    return this.brewwqlService.execute(query);
  }
}