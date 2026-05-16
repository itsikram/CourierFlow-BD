import { Controller, Get, Put, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantsService } from './tenants.service';

@ApiTags('Tenants')
@Controller({
  path: 'tenants',
  version: '1',
})
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current tenant details' })
  async getMyTenant(@Req() req: any) {
    return this.tenantsService.findById(req.user.tenantId);
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update tenant settings' })
  async updateSettings(@Req() req: any, @Body() settings: any) {
    return this.tenantsService.updateSettings(req.user.tenantId, settings);
  }
}
