import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SmsService } from '../sms/sms.service';
import { QueueService } from '../queue/queue.service';
import { CourierProvider, TrackingStatus, OrderStatus } from '@prisma/client';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly smsService: SmsService,
    private readonly queueService: QueueService,
  ) {}

  async processWebhook(data: {
    provider: string;
    payload: any;
    signature?: string;
    tenantId?: string;
  }) {
    const { provider, payload, signature } = data;

    this.logger.log(`Processing webhook from ${provider}`);

    // Log the webhook
    const webhookLog = await this.prisma.webhookLog.create({
      data: {
        provider,
        payload,
        signature,
        status: 'PENDING',
      },
    });

    try {
      // Verify signature if provided
      if (signature && !this.verifySignature(provider, payload, signature)) {
        throw new Error('Invalid webhook signature');
      }

      // Process based on provider
      let result: any;
      switch (provider.toUpperCase()) {
        case CourierProvider.PATHAO:
          result = await this.processPathaoWebhook(payload);
          break;
        case CourierProvider.REDX:
          result = await this.processRedxWebhook(payload);
          break;
        case CourierProvider.STEADFAST:
          result = await this.processSteadfastWebhook(payload);
          break;
        case CourierProvider.PAPERFLY:
          result = await this.processPaperflyWebhook(payload);
          break;
        default:
          throw new Error(`Unknown provider: ${provider}`);
      }

      // Update webhook log
      await this.prisma.webhookLog.update({
        where: { id: webhookLog.id },
        data: {
          status: 'SUCCESS',
          processedAt: new Date(),
        },
      });

      return result;
    } catch (error) {
      // Update webhook log with error
      await this.prisma.webhookLog.update({
        where: { id: webhookLog.id },
        data: {
          status: 'FAILED',
          errorMessage: error.message,
        },
      });

      this.logger.error(`Webhook processing failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  private async processPathaoWebhook(payload: any) {
    const { trackingId, status, location, timestamp } = this.parsePathaoPayload(payload);
    return this.updateTrackingAndNotify(trackingId, status, location, timestamp, 'PATHAO');
  }

  private async processRedxWebhook(payload: any) {
    const { trackingId, status, location, timestamp } = this.parseRedxPayload(payload);
    return this.updateTrackingAndNotify(trackingId, status, location, timestamp, 'REDX');
  }

  private async processSteadfastWebhook(payload: any) {
    const { trackingId, status, location, timestamp } = this.parseSteadfastPayload(payload);
    return this.updateTrackingAndNotify(trackingId, status, location, timestamp, 'STEADFAST');
  }

  private async processPaperflyWebhook(payload: any) {
    const { trackingId, status, location, timestamp } = this.parsePaperflyPayload(payload);
    return this.updateTrackingAndNotify(trackingId, status, location, timestamp, 'PAPERFLY');
  }

  private async updateTrackingAndNotify(
    trackingId: string,
    status: string,
    location: string,
    timestamp: Date,
    provider: string,
  ) {
    // Find order by tracking ID
    const order = await this.prisma.order.findFirst({
      where: { trackingId },
      include: { courier: true },
    });

    if (!order) {
      throw new Error(`Order not found for tracking ID: ${trackingId}`);
    }

    // Map courier status to our tracking status
    const trackingStatus = this.mapCourierStatus(status);
    const orderStatus = this.mapTrackingToOrderStatus(trackingStatus);

    // Create tracking event
    await this.prisma.trackingEvent.create({
      data: {
        orderId: order.id,
        status: trackingStatus,
        description: `Status updated by ${provider}`,
        location,
        courierData: { status, provider },
        occurredAt: timestamp,
      },
    });

    // Update order status
    if (orderStatus !== order.status) {
      await this.prisma.order.update({
        where: { id: order.id },
        data: { status: orderStatus },
      });
    }

    // Create notification
    await this.notificationsService.create({
      tenantId: order.tenantId,
      userId: order.userId,
      orderId: order.id,
      type: 'TRACKING_UPDATE',
      title: 'Tracking Update',
      message: `Order #${order.id.slice(-6)} is now ${trackingStatus}`,
      data: { trackingStatus, location, provider },
    });

    // Send SMS for important status updates
    if (this.shouldSendSms(trackingStatus)) {
      let message: string;
      switch (trackingStatus) {
        case TrackingStatus.OUT_FOR_DELIVERY:
          message = this.smsService.getOutForDeliveryTemplate(order.customerName, trackingId);
          break;
        case TrackingStatus.DELIVERED:
          message = this.smsService.getDeliveredTemplate(order.customerName, trackingId);
          break;
        case TrackingStatus.RETURNED:
          message = this.smsService.getDeliveryFailedTemplate(order.customerName, trackingId);
          break;
        default:
          message = '';
      }

      if (message) {
        await this.queueService.addSmsJob({
          tenantId: order.tenantId,
          orderId: order.id,
          phone: order.customerPhone,
          message,
          provider: 'twilio',
        });
      }
    }

    // Update COD settlement for delivered orders
    if (trackingStatus === TrackingStatus.DELIVERED) {
      await this.updateCodSettlement(order.id);
    }

    this.logger.log(`Updated tracking for order ${order.id}: ${trackingStatus}`);

    return { success: true, orderId: order.id, status: trackingStatus };
  }

  private async updateCodSettlement(orderId: string) {
    const existingSettlement = await this.prisma.cODSettlement.findUnique({
      where: { orderId },
    });

    if (existingSettlement) {
      await this.prisma.cODSettlement.update({
        where: { orderId },
        data: {
          status: 'PROCESSING',
        },
      });
    }
  }

  private shouldSendSms(status: TrackingStatus): boolean {
    const smsStatuses = [
      TrackingStatus.OUT_FOR_DELIVERY,
      TrackingStatus.DELIVERED,
      TrackingStatus.RETURNED,
    ];
    return (smsStatuses as readonly TrackingStatus[]).includes(status);
  }

  private mapCourierStatus(status: string): TrackingStatus {
    const statusMap: Record<string, TrackingStatus> = {
      'picked': TrackingStatus.PICKED,
      'in_transit': TrackingStatus.IN_TRANSIT,
      'hub_received': TrackingStatus.HUB_RECEIVED,
      'out_for_delivery': TrackingStatus.OUT_FOR_DELIVERY,
      'delivered': TrackingStatus.DELIVERED,
      'partial_delivered': TrackingStatus.PARTIAL_DELIVERED,
      'returned': TrackingStatus.RETURNED,
      'pending': TrackingStatus.PENDING,
    };

    return statusMap[status.toLowerCase()] || TrackingStatus.PENDING;
  }

  private mapTrackingToOrderStatus(trackingStatus: TrackingStatus): OrderStatus {
    const statusMap: Record<TrackingStatus, OrderStatus> = {
      [TrackingStatus.PENDING]: OrderStatus.PENDING,
      [TrackingStatus.PICKED]: OrderStatus.SHIPPED,
      [TrackingStatus.IN_TRANSIT]: OrderStatus.SHIPPED,
      [TrackingStatus.HUB_RECEIVED]: OrderStatus.SHIPPED,
      [TrackingStatus.OUT_FOR_DELIVERY]: OrderStatus.SHIPPED,
      [TrackingStatus.DELIVERED]: OrderStatus.DELIVERED,
      [TrackingStatus.PARTIAL_DELIVERED]: OrderStatus.DELIVERED,
      [TrackingStatus.RETURNED]: OrderStatus.RETURNED,
    };

    return statusMap[trackingStatus];
  }

  private verifySignature(provider: string, payload: any, signature: string): boolean {
    // TODO: Implement proper signature verification for each courier
    return true;
  }

  // Payload parsers (implement actual parsing based on courier documentation)
  private parsePathaoPayload(payload: any) {
    return {
      trackingId: payload.tracking_id || payload.consignment_id,
      status: payload.status || payload.delivery_status,
      location: payload.location || payload.hub_name,
      timestamp: new Date(payload.timestamp || payload.updated_at || Date.now()),
    };
  }

  private parseRedxPayload(payload: any) {
    return {
      trackingId: payload.tracking_id || payload.order_id,
      status: payload.status || payload.delivery_status,
      location: payload.location || payload.current_hub,
      timestamp: new Date(payload.timestamp || payload.updated_at || Date.now()),
    };
  }

  private parseSteadfastPayload(payload: any) {
    return {
      trackingId: payload.tracking_id || payload.consignment_id,
      status: payload.status || payload.delivery_status,
      location: payload.location,
      timestamp: new Date(payload.timestamp || Date.now()),
    };
  }

  private parsePaperflyPayload(payload: any) {
    return {
      trackingId: payload.tracking_id || payload.waybill,
      status: payload.status || payload.delivery_status,
      location: payload.location || payload.hub,
      timestamp: new Date(payload.timestamp || payload.event_time || Date.now()),
    };
  }
}
