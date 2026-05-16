import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CodService } from './cod.service';

@ApiTags('COD')
@Controller({
  path: 'cod',
  version: '1',
})
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CodController {
  constructor(private readonly codService: CodService) {}

  @Get('pending')
  @ApiOperation({ summary: 'Get pending COD settlements' })
  async getPending(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('courierId') courierId?: string,
  ) {
    return this.codService.getPendingCOD(req.user.tenantId, {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      courierId,
    });
  }

  @Get('settled')
  @ApiOperation({ summary: 'Get settled COD reports' })
  async getSettled(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.codService.getSettledCOD(req.user.tenantId, {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get COD statistics' })
  async getStats(@Req() req: any) {
    return this.codService.getCODStats(req.user.tenantId);
  }
}
