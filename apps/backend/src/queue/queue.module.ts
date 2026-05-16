import { Global, Module, forwardRef } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { QueueService } from './queue.service';
import { SmsProcessor } from './processors/sms.processor';
import { WebhookProcessor } from './processors/webhook.processor';
import { TrackingProcessor } from './processors/tracking.processor';
import { SmsModule } from '../sms/sms.module';
import { TrackingModule } from '../tracking/tracking.module';
import { WebhooksModule } from '../webhooks/webhooks.module';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST', 'localhost'),
          port: config.get('REDIS_PORT', 6379),
        },
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 50,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
        },
      }),
    }),
    BullModule.registerQueue(
      { name: 'sms' },
      { name: 'webhook' },
      { name: 'tracking' },
      { name: 'email' },
    ),
    SmsModule,
    TrackingModule,
    forwardRef(() => WebhooksModule),
  ],
  providers: [QueueService, SmsProcessor, WebhookProcessor, TrackingProcessor],
  exports: [QueueService, BullModule],
})
export class QueueModule {}
