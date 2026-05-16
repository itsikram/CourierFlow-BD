import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CodService {
  private readonly logger = new Logger(CodService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getPendingCOD(tenantId: string, options: { page?: number; limit?: number; courierId?: string }) {
    const { page = 1, limit = 20, courierId } = options;

    const where: any = {
      tenantId,
      status: { in: ['PENDING', 'PROCESSING'] },
    };

    if (courierId) {
      where.courierId = courierId;
    }

    const [settlements, total, totalAmount] = await Promise.all([
      this.prisma.cODSettlement.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            select: {
              id: true,
              customerName: true,
              trackingId: true,
              codAmount: true,
            },
          },
          courier: {
            select: { id: true, name: true },
          },
        },
      }),
      this.prisma.cODSettlement.count({ where }),
      this.prisma.cODSettlement.aggregate({
        where,
        _sum: { amount: true },
      }),
    ]);

    return {
      data: settlements,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        totalAmount: totalAmount._sum.amount || 0,
      },
    };
  }

  async getSettledCOD(tenantId: string, options: { page?: number; limit?: number; startDate?: Date; endDate?: Date }) {
    const { page = 1, limit = 20, startDate, endDate } = options;

    const where: any = {
      tenantId,
      status: 'SETTLED',
    };

    if (startDate || endDate) {
      where.settledAt = {};
      if (startDate) where.settledAt.gte = startDate;
      if (endDate) where.settledAt.lte = endDate;
    }

    const [settlements, total, totalAmount] = await Promise.all([
      this.prisma.cODSettlement.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { settledAt: 'desc' },
        include: {
          order: {
            select: {
              id: true,
              customerName: true,
              trackingId: true,
              codAmount: true,
            },
          },
          courier: {
            select: { id: true, name: true },
          },
        },
      }),
      this.prisma.cODSettlement.count({ where }),
      this.prisma.cODSettlement.aggregate({
        where,
        _sum: { amount: true },
      }),
    ]);

    return {
      data: settlements,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        totalAmount: totalAmount._sum.amount || 0,
      },
    };
  }

  async getCODStats(tenantId: string) {
    const [
      pendingTotal,
      settledTotal,
      disputedTotal,
      dailyStats,
      courierStats,
    ] = await Promise.all([
      this.prisma.cODSettlement.aggregate({
        where: { tenantId, status: { in: ['PENDING', 'PROCESSING'] } },
        _sum: { amount: true },
        _count: { id: true },
      }),
      this.prisma.cODSettlement.aggregate({
        where: { tenantId, status: 'SETTLED' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      this.prisma.cODSettlement.aggregate({
        where: { tenantId, status: 'DISPUTED' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      this.getDailyCODStats(tenantId),
      this.getCourierCODStats(tenantId),
    ]);

    return {
      pending: {
        count: pendingTotal._count.id,
        amount: pendingTotal._sum.amount || 0,
      },
      settled: {
        count: settledTotal._count.id,
        amount: settledTotal._sum.amount || 0,
      },
      disputed: {
        count: disputedTotal._count.id,
        amount: disputedTotal._sum.amount || 0,
      },
      daily: dailyStats,
      byCourier: courierStats,
    };
  }

  private async getDailyCODStats(tenantId: string) {
    // Get daily stats for last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    return this.prisma.$queryRaw`
      SELECT 
        DATE(created_at) as date,
        status,
        COUNT(*) as count,
        SUM(amount) as total
      FROM cod_settlements
      WHERE tenant_id = ${tenantId}
        AND created_at >= ${thirtyDaysAgo}
      GROUP BY DATE(created_at), status
      ORDER BY date DESC
    `;
  }

  private async getCourierCODStats(tenantId: string) {
    return this.prisma.cODSettlement.groupBy({
      by: ['courierId'],
      where: { tenantId },
      _sum: { amount: true },
      _count: { id: true },
    });
  }
}
