import { Controller, Get, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TrackingService } from './tracking.service';

@ApiTags('Tracking')
@Controller({
  path: 'tracking',
  version: '1',
})
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Get('orders/:orderId')
  @ApiOperation({ summary: 'Get tracking by order ID' })
  async getByOrderId(@Param('orderId') orderId: string, @Req() req: any) {
    return this.trackingService.findByOrderId(req.user.tenantId, orderId);
  }

  @Get('public/:trackingId')
  @ApiOperation({ summary: 'Public tracking lookup by tracking ID' })
  async getByTrackingId(@Param('trackingId') trackingId: string) {
    return this.trackingService.findByTrackingId(trackingId);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get tracking statistics' })
  async getStats(@Req() req: any) {
    return this.trackingService.getTrackingStats(req.user.tenantId);
  }
}
