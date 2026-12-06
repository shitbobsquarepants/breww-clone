import { Module } from '@nestjs/common';
import { EcosystemService } from './ecosystem.service';
import { PublicApiController } from './public-api.controller';
import { WebhooksController } from './webhooks.controller';
import { IntegrationsService } from './integrations.service';

@Module({
  providers: [EcosystemService, IntegrationsService],
  controllers: [PublicApiController, WebhooksController],
  exports: [EcosystemService, IntegrationsService],
})
export class EcosystemModule {}
