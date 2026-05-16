import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SmsService } from '../sms/sms.service';
import { QueueService } from '../queue/queue.service';
import { AuditService } from '../audit/audit.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly smsService: SmsService,
    private readonly queueService: QueueService,
    private readonly auditService: AuditService,
  ) {}

  async create(tenantId: string, userId: string, data: CreateOrderDto) {
    // Validate COD amount
    if (data.codAmount <= 0) {
      throw new BadRequestException('COD amount must be greater than 0');
    }

    // Create order
    const order = await this.prisma.order.create({
      data: {
        tenantId,
        userId,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerAddress: data.customerAddress,
        customerDistrict: data.customerDistrict,
        customerArea: data.customerArea,
        productName: data.productName,
        quantity: data.quantity || 1,
        productPrice: data.productPrice,
        codAmount: data.codAmount,
        notes: data.notes,
        status: 'PENDING',
      },
    });

    // Log creation
    await this.auditService.create({
      tenantId,
      userId,
      action: 'ORDER_CREATED',
      entity: 'Order',
      entityId: order.id,
      newValues: data,
    });

    // Create notification
    await this.notificationsService.create({
      tenantId,
      userId,
      orderId: order.id,
      type: 'ORDER_CREATED',
      title: 'New Order Created',
      message: `Order #${order.id.slice(-6)} for ${data.customerName} created successfully`,
    });

    this.logger.log(`Order created: ${order.id} for tenant ${tenantId}`);

    return order;
  }

  async findAll(
    tenantId: string,
    options: {
      page?: number;
      limit?: number;
      status?: string;
      search?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    const { page = 1, limit = 20, status, search, startDate, endDate } = options;

    const where: any = { tenantId };

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerPhone: { contains: search, mode: 'insensitive' } },
        { trackingId: { contains: search, mode: 'insensitive' } },
        { productName: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          courier: true,
          trackingEvents: {
            orderBy: { occurredAt: 'desc' },
            take: 1,
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(tenantId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      include: {
        courier: true,
        trackingEvents: {
          orderBy: { occurredAt: 'desc' },
        },
        codSettlement: true,
        smsLogs: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async update(tenantId: string, userId: string, id: string, data: UpdateOrderDto) {
    const order = await this.findOne(tenantId, id);

    const oldValues = { ...order };

    const updatedOrder = await this.prisma.order.update({
      where: { id },
      data: {
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerAddress: data.customerAddress,
        customerDistrict: data.customerDistrict,
        customerArea: data.customerArea,
        productName: data.productName,
        quantity: data.quantity,
        codAmount: data.codAmount,
        notes: data.notes,
        status: data.status as any,
      },
    });

    // Log update
    await this.auditService.create({
      tenantId,
      userId,
      action: 'ORDER_UPDATED',
      entity: 'Order',
      entityId: id,
      oldValues,
      newValues: data,
    });

    // Create notification for status change
    if (data.status && data.status !== order.status) {
      await this.notificationsService.create({
        tenantId,
        userId,
        orderId: id,
        type: 'ORDER_UPDATED',
        title: 'Order Status Updated',
        message: `Order #${id.slice(-6)} status changed from ${order.status} to ${data.status}`,
      });
    }

    return updatedOrder;
  }

  async remove(tenantId: string, userId: string, id: string) {
    const order = await this.findOne(tenantId, id);

    // Soft delete is handled by Prisma middleware
    await this.prisma.order.delete({
      where: { id },
    });

    // Log deletion
    await this.auditService.create({
      tenantId,
      userId,
      action: 'ORDER_DELETED',
      entity: 'Order',
      entityId: id,
      oldValues: order,
    });

    this.logger.log(`Order deleted: ${id}`);

    return { success: true };
  }

  async bulkCreate(tenantId: string, userId: string, orders: CreateOrderDto[]) {
    const results = await Promise.all(
      orders.map((order) =>
        this.create(tenantId, userId, order).catch((error) => ({
          error: error.message,
          order,
        })),
      ),
    );

    const successful = results.filter((r: any) => !r.error);
    const failed = results.filter((r: any) => r.error);

    return {
      successful: successful.length,
      failed: failed.length,
      errors: failed,
    };
  }

  async getStats(tenantId: string) {
    const [
      totalOrders,
      pendingOrders,
      deliveredOrders,
      returnedOrders,
      todaysOrders,
      totalCod,
      pendingCod,
    ] = await Promise.all([
      this.prisma.order.count({ where: { tenantId } }),
      this.prisma.order.count({ where: { tenantId, status: 'PENDING' } }),
      this.prisma.order.count({ where: { tenantId, status: 'DELIVERED' } }),
      this.prisma.order.count({ where: { tenantId, status: 'RETURNED' } }),
      this.prisma.order.count({
        where: {
          tenantId,
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
      this.prisma.order.aggregate({
        where: { tenantId },
        _sum: { codAmount: true },
      }),
      this.prisma.order.aggregate({
        where: {
          tenantId,
          status: { not: 'DELIVERED' },
        },
        _sum: { codAmount: true },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      deliveredOrders,
      returnedOrders,
      todaysOrders,
      totalCod: totalCod._sum.codAmount || 0,
      pendingCod: pendingCod._sum.codAmount || 0,
      successRate: totalOrders > 0 ? (deliveredOrders / totalOrders) * 100 : 0,
    };
  }
}
