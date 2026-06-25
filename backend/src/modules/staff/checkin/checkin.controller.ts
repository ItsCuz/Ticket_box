import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { CheckinService } from './checkin.service';
import { JwtAuthGuard } from '../../../core/gateway/guards/jwt-auth.guard';
import { RbacGuard } from '../../../core/gateway/guards/rbac.guard';
import { RequirePermissions } from '../../../core/gateway/decorators/require-permissions.decorator';
import { PERMISSIONS } from '../../../core/common/constants/permissions.constants';

export class CheckinSyncDto {
  ticket_id: string;
  scanned_at: string;
  device_id: string;
}

@Controller('checkin')
@UseGuards(JwtAuthGuard, RbacGuard)
export class CheckinController {
  constructor(private readonly checkinService: CheckinService) {}

  @Post('sync')
  @RequirePermissions(PERMISSIONS.STAFF_SYNC_DATA)
  async syncBatch(@Body() records: CheckinSyncDto[], @Request() req: any) {
    const staffId = req.user.sub;
    return this.checkinService.syncBatch(records, staffId);
  }

  @Get('tickets/:concertId')
  @RequirePermissions(PERMISSIONS.ATTENDEE_SCAN_TICKET)
  async getValidTickets(@Param('concertId') concertId: string) {
    return this.checkinService.getValidTickets(concertId);
  }
}
