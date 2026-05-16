import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { SmsService } from '../../sms/sms.service';

@Processor('sms', {
  concurrency: 5,
})
export class SmsProcessor extends WorkerHost {
  private readonly logger = new Logger(SmsProcessor.name);

  constructor(private readonly smsService: SmsService) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    this.logger.debug(`Processing SMS job ${job.id}`);

    const { tenantId, orderId, phone, message, provider } = job.data;

    try {
      const result = await this.smsService.sendSms({
        tenantId,
        orderId,
        phone,
        message,
        provider,
      });

      this.logger.debug(`SMS sent successfully: ${result.id}`);
      return result;
    } catch (error) {
      this.logger.error(`SMS sending failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    this.logger.debug(`SMS job ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    this.logger.error(`SMS job ${job.id} failed: ${error.message}`);
  }
}
