import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { TrackingService } from '../../tracking/tracking.service';

@Processor('tracking', {
  concurrency: 5,
})
export class TrackingProcessor extends WorkerHost {
  private readonly logger = new Logger(TrackingProcessor.name);

  constructor(private readonly trackingService: TrackingService) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    this.logger.debug(`Processing tracking sync job ${job.id}`);

    const { orderId, trackingId, courierId } = job.data;

    try {
      const result = await this.trackingService.syncTrackingStatus({
        orderId,
        trackingId,
        courierId,
      });

      this.logger.debug(`Tracking sync completed for order ${orderId}`);
      return result;
    } catch (error) {
      this.logger.error(`Tracking sync failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    this.logger.debug(`Tracking job ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    this.logger.error(`Tracking job ${job.id} failed: ${error.message}`);
  }
}
