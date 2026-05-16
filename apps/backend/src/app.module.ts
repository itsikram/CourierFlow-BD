import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TenantsModule } from './tenants/tenants.module';
import { OrdersModule } from './orders/orders.module';
import { CouriersModule } from './couriers/couriers.module';
import { TrackingModule } from './tracking/tracking.module';
import { CodModule } from './cod/cod.module';
import { SmsModule } from './sms/sms.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { NotificationsModule } from './notifications/notifications.module';
import { TeamsModule } from './teams/teams.module';
import { BillingModule } from './billing/billing.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { QueueModule } from './queue/queue.module';
import { AuditModule } from './audit/audit.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    PrismaModule,
    QueueModule,
    AuthModule,
    UsersModule,
    TenantsModule,
    OrdersModule,
    CouriersModule,
    TrackingModule,
    CodModule,
    SmsModule,
    WebhooksModule,
    NotificationsModule,
    TeamsModule,
    BillingModule,
    AnalyticsModule,
    AuditModule,
    AdminModule,
  ],
})
export class AppModule {}
