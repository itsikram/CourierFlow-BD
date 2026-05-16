import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CouriersService } from './couriers.service';

@ApiTags('Couriers')
@Controller({
  path: 'couriers',
  version: '1',
})
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CouriersController {
  constructor(private readonly couriersService: CouriersService) {}

  @Get()
  @ApiOperation({ summary: 'Get all courier integrations' })
  async findAll(@Req() req: any) {
    return this.couriersService.findAll(req.user.tenantId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add courier integration' })
  async create(@Body() data: any, @Req() req: any) {
    return this.couriersService.create(req.user.tenantId, data);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get courier by ID' })
  async findOne(@Param('id') id: string, @Req() req: any) {
    return this.couriersService.findOne(req.user.tenantId, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update courier integration' })
  async update(@Param('id') id: string, @Body() data: any, @Req() req: any) {
    return this.couriersService.update(req.user.tenantId, id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete courier integration' })
  async delete(@Param('id') id: string, @Req() req: any) {
    return this.couriersService.delete(req.user.tenantId, id);
  }

  @Post(':id/orders/:orderId/parcel')
  @ApiOperation({ summary: 'Create parcel with courier for order' })
  async createParcel(
    @Param('id') courierId: string,
    @Param('orderId') orderId: string,
    @Req() req: any,
  ) {
    return this.couriersService.createParcel(req.user.tenantId, courierId, orderId);
  }

  @Post('orders/:orderId/cancel')
  @ApiOperation({ summary: 'Cancel courier parcel' })
  async cancelParcel(@Param('orderId') orderId: string, @Req() req: any) {
    return this.couriersService.cancelParcel(req.user.tenantId, orderId);
  }
}
