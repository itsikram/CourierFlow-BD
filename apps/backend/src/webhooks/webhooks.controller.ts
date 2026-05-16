import { Controller, Post, Body, Headers, Param, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { WebhooksService } from './webhooks.service';
import { QueueService } from '../queue/queue.service';

@ApiTags('Webhooks')
@Controller({
  path: 'webhooks',
  version: '1',
})
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(
    private readonly webhooksService: WebhooksService,
    private readonly queueService: QueueService,
  ) {}

  @Post(':provider')
  @ApiOperation({ summary: 'Receive courier webhook' })
  async receiveWebhook(
    @Param('provider') provider: string,
    @Body() payload: any,
    @Headers('x-signature') signature?: string,
  ) {
    this.logger.log(`Received webhook from ${provider}`);

    // Add to queue for async processing
    await this.queueService.addWebhookJob({
      provider: provider.toUpperCase(),
      payload,
      signature,
    });

    return { received: true, provider };
  }
}
