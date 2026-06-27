import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '../../../core/common/constants/permissions.constants';
import type { UserContext } from '../../../core/common/types/user-context.type';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import { RequirePermissions } from '../../../core/gateway/decorators/require-permissions.decorator';
import { DashboardService } from './dashboard.service';

@ApiTags('Organizer Dashboard')
@ApiBearerAuth()
@Controller('organizer/dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.TICKET_VIEW_SALES_OWN)
  @ApiOperation({ summary: 'Get organizer dashboard overview' })
  async getOverview(@CurrentUser() user: UserContext) {
    return {
      success: true,
      data: await this.dashboardService.getOverview(user.sub),
    };
  }
}
