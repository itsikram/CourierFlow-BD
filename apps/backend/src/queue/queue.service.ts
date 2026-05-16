import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(
    @InjectQueue('sms') private smsQueue: Queue,
    @InjectQueue('webhook') private webhookQueue: Queue,
    @InjectQueue('tracking') private trackingQueue: Queue,
    @InjectQueue('email') private emailQueue: Queue,
  ) {}

  // SMS Queue
  async addSmsJob(data: {
    tenantId: string;
    orderId?: string;
    phone: string;
    message: string;
    provider: string;
  }) {
    const job = await this.smsQueue.add('send-sms', data, {
      delay: 0,
      priority: 1,
    });
    this.logger.debug(`SMS job added: ${job.id}`);
    return job;
  }

  // Webhook Queue
  async addWebhookJob(data: {
    provider: string;
    payload: any;
    signature?: string;
    tenantId?: string;
  }) {
    const job = await this.webhookQueue.add('process-webhook', data, {
      delay: 0,
      priority: 2,
    });
    this.logger.debug(`Webhook job added: ${job.id}`);
    return job;
  }

  // Tracking Sync Queue
  async addTrackingSyncJob(data: {
    orderId: string;
    trackingId: string;
    courierId: string;
  }) {
    const job = await this.trackingQueue.add('sync-tracking', data, {
      delay: 0,
      priority: 3,
    });
    this.logger.debug(`Tracking sync job added: ${job.id}`);
    return job;
  }

  // Email Queue
  async addEmailJob(data: {
    to: string;
    subject: string;
    template: string;
    data: any;
  }) {
    const job = await this.emailQueue.add('send-email', data, {
      delay: 0,
      priority: 1,
    });
    this.logger.debug(`Email job added: ${job.id}`);
    return job;
  }

  // Get queue status
  async getQueueStatus() {
    const [sms, webhook, tracking, email] = await Promise.all([
      this.smsQueue.getJobCounts(),
      this.webhookQueue.getJobCounts(),
      this.trackingQueue.getJobCounts(),
      this.emailQueue.getJobCounts(),
    ]);

    return {
      sms,
      webhook,
      tracking,
      email,
    };
  }
}
