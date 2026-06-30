import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '../../../core/common/constants/permissions.constants';
import type { UserContext } from '../../../core/common/types/user-context.type';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import { RequirePermissions } from '../../../core/gateway/decorators/require-permissions.decorator';
import { OrganizerReportQueryDto } from './dto/report-query.dto';
import { OrganizerReportService } from './report.service';

@ApiTags('Organizer Reports')
@ApiBearerAuth()
@Controller('organizer/reports')
export class OrganizerReportController {
  constructor(private readonly reportService: OrganizerReportService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.TICKET_VIEW_SALES_OWN)
  @ApiOperation({ summary: 'Get sales and check-in reports for organizer' })
  async getReports(
    @CurrentUser() user: UserContext,
    @Query() query: OrganizerReportQueryDto,
  ) {
    return {
      success: true,
      data: await this.reportService.getReports(user.sub, query),
    };
  }
}
