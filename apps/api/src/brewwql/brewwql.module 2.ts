import { Module } from "@nestjs/common";
import { BrewwqlService } from "./brewwql.service";
import { BrewwqlController } from "./brewwql.controller";

import { BrewwqlQueryDto } from "./brewwql.dto";

@Module({
  controllers: [BrewwqlController],
  providers: [BrewwqlService],
  exports: [BrewwqlService],
})
export class BrewwqlModule {}
