import { Controller, Get, Patch, Param, Body, Query } from '@nestjs/common';
import { EventsService } from './events.service';
import { ConcertStatus } from '@prisma/client';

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

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: ConcertStatus,
  ) {
    const data = await this.eventsService.updateStatus(id, status);
    return { success: true, data };
  }
}

