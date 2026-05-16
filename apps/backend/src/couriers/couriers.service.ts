import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { PrismaService } from '../prisma/prisma.service';
import { CourierProvider } from '@prisma/client';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class CouriersService {
  private readonly logger = new Logger(CouriersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly httpService: HttpService,
  ) {}

  async findAll(tenantId: string) {
    return this.prisma.courierIntegration.findMany({
      where: { tenantId },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const courier = await this.prisma.courierIntegration.findFirst({
      where: { id, tenantId },
    });

    if (!courier) {
      throw new NotFoundException('Courier integration not found');
    }

    return courier;
  }

  async create(tenantId: string, data: {
    name: string;
    provider: CourierProvider;
    credentials: Record<string, string>;
    settings?: Record<string, any>;
  }) {
    return this.prisma.courierIntegration.create({
      data: {
        tenantId,
        name: data.name,
        provider: data.provider,
        credentials: data.credentials,
        settings: data.settings || {},
        isActive: true,
      },
    });
  }

  async update(tenantId: string, id: string, data: {
    name?: string;
    credentials?: Record<string, string>;
    settings?: Record<string, any>;
    isActive?: boolean;
  }) {
    await this.findOne(tenantId, id);

    return this.prisma.courierIntegration.update({
      where: { id },
      data: {
        name: data.name,
        credentials: data.credentials,
        settings: data.settings,
        isActive: data.isActive,
      },
    });
  }

  async delete(tenantId: string, id: string) {
    await this.findOne(tenantId, id);

    return this.prisma.courierIntegration.delete({
      where: { id },
    });
  }

  // Create parcel with courier
  async createParcel(tenantId: string, courierId: string, orderId: string) {
    const courier = await this.findOne(tenantId, courierId);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    try {
      let trackingId: string;

      switch (courier.provider) {
        case CourierProvider.PATHAO:
          trackingId = await this.createPathaoParcel(courier.credentials, order);
          break;
        case CourierProvider.REDX:
          trackingId = await this.createRedxParcel(courier.credentials, order);
          break;
        case CourierProvider.STEADFAST:
          trackingId = await this.createSteadfastParcel(courier.credentials, order);
          break;
        case CourierProvider.PAPERFLY:
          trackingId = await this.createPaperflyParcel(courier.credentials, order);
          break;
        default:
          throw new BadRequestException('Unsupported courier provider');
      }

      // Update order with tracking info
      await this.prisma.order.update({
        where: { id: orderId },
        data: {
          courierId,
          trackingId,
          status: 'SHIPPED',
        },
      });

      // Create tracking event
      await this.prisma.trackingEvent.create({
        data: {
          orderId,
          status: 'PICKED',
          description: 'Parcel created with courier',
          location:
            (courier.settings as { pickupLocation?: string } | null)?.pickupLocation ||
            'Seller Location',
          occurredAt: new Date(),
        },
      });

      this.logger.log(`Parcel created for order ${orderId} with ${courier.provider}, tracking: ${trackingId}`);

      return { success: true, trackingId };
    } catch (error) {
      this.logger.error(`Failed to create parcel: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to create parcel: ${error.message}`);
    }
  }

  // Cancel parcel
  async cancelParcel(tenantId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId },
      include: { courier: true },
    });

    if (!order || !order.courier) {
      throw new NotFoundException('Order or courier not found');
    }

    try {
      switch (order.courier.provider) {
        case CourierProvider.PATHAO:
          await this.cancelPathaoParcel(order.courier.credentials, order.trackingId);
          break;
        case CourierProvider.REDX:
          await this.cancelRedxParcel(order.courier.credentials, order.trackingId);
          break;
        case CourierProvider.STEADFAST:
          await this.cancelSteadfastParcel(order.courier.credentials, order.trackingId);
          break;
        case CourierProvider.PAPERFLY:
          await this.cancelPaperflyParcel(order.courier.credentials, order.trackingId);
          break;
      }

      // Update order status
      await this.prisma.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
        },
      });

      return { success: true };
    } catch (error) {
      this.logger.error(`Failed to cancel parcel: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to cancel parcel: ${error.message}`);
    }
  }

  // Courier-specific implementations (placeholders for actual API integration)
  private async createPathaoParcel(credentials: any, order: any): Promise<string> {
    // TODO: Implement actual Pathao API integration
    this.logger.log('Creating Pathao parcel');
    return `PA-${Date.now()}`;
  }

  private async createRedxParcel(credentials: any, order: any): Promise<string> {
    // TODO: Implement actual RedX API integration
    this.logger.log('Creating RedX parcel');
    return `RD-${Date.now()}`;
  }

  private async createSteadfastParcel(credentials: any, order: any): Promise<string> {
    // TODO: Implement actual Steadfast API integration
    this.logger.log('Creating Steadfast parcel');
    return `SF-${Date.now()}`;
  }

  private async createPaperflyParcel(credentials: any, order: any): Promise<string> {
    // TODO: Implement actual Paperfly API integration
    this.logger.log('Creating Paperfly parcel');
    return `PF-${Date.now()}`;
  }

  private async cancelPathaoParcel(credentials: any, trackingId: string | null): Promise<void> {
    this.logger.log(`Cancelling Pathao parcel: ${trackingId}`);
  }

  private async cancelRedxParcel(credentials: any, trackingId: string | null): Promise<void> {
    this.logger.log(`Cancelling RedX parcel: ${trackingId}`);
  }

  private async cancelSteadfastParcel(credentials: any, trackingId: string | null): Promise<void> {
    this.logger.log(`Cancelling Steadfast parcel: ${trackingId}`);
  }

  private async cancelPaperflyParcel(credentials: any, trackingId: string | null): Promise<void> {
    this.logger.log(`Cancelling Paperfly parcel: ${trackingId}`);
  }
}
