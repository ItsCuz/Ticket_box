import { Controller, Get, Patch, Param, Body, Query } from '@nestjs/common';
import { EventsService } from './events.service';
import { ConcertStatus } from '@prisma/client';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '../../core/common/constants/permissions.constants';
import type { UserContext } from '../../core/common/types/user-context.type';
import { CurrentUser } from '../../core/gateway/decorators/current-user.decorator';
import { RequirePermissions } from '../../core/gateway/decorators/require-permissions.decorator';

@ApiTags('Admin Events')
@ApiBearerAuth()
@RequirePermissions(PERMISSIONS.EVENT_MANAGE_ALL)
@Controller('admin/events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async getEvents(
    @Query('status') status?: ConcertStatus,
    @Query('search') search?: string,
    @Query('isUrgent') isUrgent?: string,
  ) {
    const isUrgentBool = isUrgent === 'true';
    const data = await this.eventsService.findAll({
      status,
      search,
      isUrgent: isUrgentBool,
    });
    return { success: true, data };
  }

  @Get(':id')
  async getEventById(@Param('id') id: string) {
    const data = await this.eventsService.findOne(id);
    return { success: true, data };
  }

  @Get(':id/staff')
  async getAssignedStaff(@Param('id') id: string) {
    const data = await this.eventsService.getAssignedStaff(id);
    return { success: true, data };
  }

  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: UserContext,
    @Param('id') id: string,
    @Body('status') status: ConcertStatus,
  ) {
    const data = await this.eventsService.updateStatus(id, status, user.sub);
    return { success: true, data };
  }
}
