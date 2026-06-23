import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';

@Controller('admin/dashboard')
// @UseGuards(AuthGuard('jwt')) // Temporarily comment out if we just want to test without auth token easily, or keep it if frontend sends it.
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  async getSummary(@Query('range') range?: string) {
    return this.dashboardService.getSummary(range || 'today');
  }
}
