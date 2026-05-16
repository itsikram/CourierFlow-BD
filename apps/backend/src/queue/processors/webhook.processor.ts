import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { WebhooksService } from '../../webhooks/webhooks.service';

@Processor('webhook', {
  concurrency: 10,
})
export class WebhookProcessor extends WorkerHost {
  private readonly logger = new Logger(WebhookProcessor.name);

  constructor(private readonly webhooksService: WebhooksService) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    this.logger.debug(`Processing webhook job ${job.id}`);

    const { provider, payload, signature, tenantId } = job.data;

    try {
      const result = await this.webhooksService.processWebhook({
        provider,
        payload,
        signature,
        tenantId,
      });

      this.logger.debug(`Webhook processed successfully`);
      return result;
    } catch (error) {
      this.logger.error(`Webhook processing failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    this.logger.debug(`Webhook job ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    this.logger.error(`Webhook job ${job.id} failed: ${error.message}`);
  }
}
