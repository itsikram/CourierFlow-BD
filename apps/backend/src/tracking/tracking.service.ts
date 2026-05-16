import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class TrackingService {
  private readonly logger = new Logger(TrackingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findByOrderId(tenantId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId },
      include: {
        trackingEvents: {
          orderBy: { occurredAt: 'desc' },
        },
        courier: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return {
      order,
      currentStatus: order.trackingEvents[0] || null,
      timeline: order.trackingEvents,
    };
  }

  async findByTrackingId(trackingId: string) {
    const order = await this.prisma.order.findFirst({
      where: { trackingId },
      include: {
        trackingEvents: {
          orderBy: { occurredAt: 'desc' },
        },
        courier: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Tracking ID not found');
    }

    return {
      order,
      currentStatus: order.trackingEvents[0] || null,
      timeline: order.trackingEvents,
    };
  }

  async syncTrackingStatus(data: {
    orderId: string;
    trackingId: string;
    courierId: string;
  }) {
    const { orderId, trackingId, courierId } = data;

    // This would make an API call to the courier to get latest status
    // For now, we'll just log that a sync was requested
    this.logger.log(`Sync requested for order ${orderId}, tracking ${trackingId}`);

    // TODO: Implement actual courier API integration for tracking sync

    return { success: true, message: 'Tracking sync initiated' };
  }

  async getTrackingStats(tenantId: string) {
    const stats = await this.prisma.$queryRaw`
      SELECT 
        status,
        COUNT(*) as count
      FROM tracking_events
      WHERE order_id IN (
        SELECT id FROM orders WHERE tenant_id = ${tenantId}
      )
      AND occurred_at >= NOW() - INTERVAL '30 days'
      GROUP BY status
    `;

    return stats;
  }
}
