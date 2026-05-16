import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import twilio from 'twilio';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private twilioClient: twilio.Twilio | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    const twilioSid = this.configService.get('TWILIO_SID');
    const twilioToken = this.configService.get('TWILIO_TOKEN');

    if (twilioSid?.startsWith('AC') && twilioToken) {
      this.twilioClient = twilio(twilioSid, twilioToken);
    }
  }

  async sendSms(data: {
    tenantId: string;
    orderId?: string;
    phone: string;
    message: string;
    provider?: string;
  }) {
    const { tenantId, orderId, phone, message, provider = 'twilio' } = data;

    // Create SMS log entry
    const smsLog = await this.prisma.sMSLog.create({
      data: {
        tenantId,
        orderId,
        phone,
        message,
        provider,
        status: 'PENDING',
      },
    });

    try {
      let result: any;

      switch (provider) {
        case 'twilio':
          result = await this.sendTwilioSms(phone, message);
          break;
        case 'bulksmsbd':
          result = await this.sendBulkSMSBD(phone, message);
          break;
        default:
          throw new Error(`Unsupported SMS provider: ${provider}`);
      }

      // Update SMS log with success
      await this.prisma.sMSLog.update({
        where: { id: smsLog.id },
        data: {
          status: 'SENT',
          externalId: result?.sid || result?.id,
          sentAt: new Date(),
        },
      });

      this.logger.log(`SMS sent successfully to ${phone}`);

      return { id: smsLog.id, status: 'SENT' };
    } catch (error) {
      // Update SMS log with failure
      await this.prisma.sMSLog.update({
        where: { id: smsLog.id },
        data: {
          status: 'FAILED',
          errorMessage: error.message,
        },
      });

      this.logger.error(`SMS sending failed: ${error.message}`);
      throw error;
    }
  }

  private async sendTwilioSms(phone: string, message: string): Promise<any> {
    if (!this.twilioClient) {
      throw new Error('Twilio not configured');
    }

    const fromNumber = this.configService.get('TWILIO_PHONE_NUMBER');

    return this.twilioClient.messages.create({
      body: message,
      from: fromNumber,
      to: phone,
    });
  }

  private async sendBulkSMSBD(phone: string, message: string): Promise<any> {
    // TODO: Implement BulkSMSBD API integration
    this.logger.log('Sending via BulkSMSBD');
    return { id: `BS-${Date.now()}` };
  }

  async getSmsLogs(tenantId: string, options: { page?: number; limit?: number; status?: string }) {
    const { page = 1, limit = 20, status } = options;

    const where: any = { tenantId };
    if (status) where.status = status;

    const [logs, total] = await Promise.all([
      this.prisma.sMSLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { order: true },
      }),
      this.prisma.sMSLog.count({ where }),
    ]);

    return {
      data: logs,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // Template methods for common SMS notifications
  getOrderCreatedTemplate(customerName: string, trackingId: string): string {
    return `Hi ${customerName}, your order has been placed! Tracking ID: ${trackingId}. Track at courierflow.bd`;
  }

  getOutForDeliveryTemplate(customerName: string, trackingId: string): string {
    return `Hi ${customerName}, your parcel (${trackingId}) is out for delivery today. Please keep your phone available.`;
  }

  getDeliveredTemplate(customerName: string, trackingId: string): string {
    return `Hi ${customerName}, your parcel (${trackingId}) has been delivered. Thank you for shopping with us!`;
  }

  getDeliveryFailedTemplate(customerName: string, trackingId: string): string {
    return `Hi ${customerName}, we couldn't deliver your parcel (${trackingId}). Please contact us to reschedule.`;
  }
}
