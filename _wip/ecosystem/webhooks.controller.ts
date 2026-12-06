import { Logger } from "@nestjs/common";
import { Controller, Post, Body } from '@nestjs/common';
import { IntegrationsService } from './ecosystem.service';

interface WebhookPayload {
  integration: string;
  event: string;
  data: Record<string, any>;
  signature: string;
  timestamp: number;
}

@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Post()
  async receiveWebhook(@Body() body: WebhookPayload) {
    this.logger?.log?.(`Received webhook for integration: ${body.integration}, event: ${body.event}`);
    return {
      received: true,
      integration: body.integration,
      event: body.event,
      processedAt: new Date(),
    };
  }

  @Post('order/created')
  async handleOrderCreated(@Body() body: WebhookPayload) {
    this.logger.log(`Handling order created webhook for: ${body.integration}`);
    return {
      status: 'processed',
      integration: body.integration,
      event: 'order.created',
      message: 'Order webhook processed successfully',
    };
  }

  @Post('batch/updated')
  async handleBatchUpdated(@Body() body: WebhookPayload) {
    this.logger.log(`Handling batch updated webhook for: ${body.integration}`);
    return {
      status: 'processed',
      integration: body.integration,
      event: 'batch.updated',
      message: 'Batch webhook processed successfully',
    };
  }

  @Post('inventory/updated')
  async handleInventoryUpdated(@Body() body: WebhookPayload) {
    this.logger.log(`Handling inventory updated webhook for: ${body.integration}`);
    return {
      status: 'processed',
      integration: body.integration,
      event: 'inventory.updated',
      message: 'Inventory webhook processed successfully',
    };
  }
}