import { Param } from "@nestjs/common";
import { Controller, Get, Post, Body } from '@nestjs/common';
import { IntegrationsService } from './ecosystem.service';
import { AuthenticationService } from '../auth/auth.service';

@Controller('api/public')
export class PublicApiController {
  constructor(
    private readonly integrationsService: IntegrationsService,
    private readonly authenticationService: AuthenticationService,
  ) {}

  @Get()
  async getApiInfo() {
    return {
      name: 'Breww Clone Public API',
      version: '1.0.0',
      description: 'Public API for Breww Clone brewery ERP',
      endpoints: {
        health: 'GET /api/public',
        integrations: 'GET/POST /api/public/integrations',
        webhooks: 'POST /api/public/webhooks',
      },
    };
  }

  @Get('integrations/:type')
  async getIntegrationStatus(@Param('type') type: string) {
    const validTypes = ['shopify', 'xero', 'quickbooks', 'mailchimp'];
    if (!validTypes.includes(type)) {
      return { error: 'Invalid integration type' };
    }
    return this.integrationsService.getIntegrationStatus(type as any);
  }

  @Post('integrations/:type/sync')
  async syncIntegration(@Param('type') type: string) {
    const validTypes = ['shopify', 'xero', 'quickbooks'];
    if (!validTypes.includes(type)) {
      return { error: 'Invalid integration type' };
    }
    return this.integrationsService.syncIntegration(type as any);
  }

  @Post('integrations/validate')
  async validateIntegrationCredentials(@Body() body: { type: string; credentials: Record<string, any> }) {
    const validTypes = ['shopify', 'xero', 'quickbooks', 'mailchimp'];
    if (!validTypes.includes(body.type)) {
      return { error: 'Invalid integration type' };
    }
    return this.integrationsService.validateCredentials(body.type, body.credentials);
  }
}