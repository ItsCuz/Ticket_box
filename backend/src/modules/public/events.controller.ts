import { Controller, Get, Query, Param } from '@nestjs/common';
import { EventsService } from './events.service';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { Public } from '../../core/gateway/decorators/public.decorator';

@ApiTags('Public Events')
@Public()
@Controller('public/events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @ApiOperation({ summary: 'Get list of public events' })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'page', required: false, type: Number })
  async getEvents(
    @Query('category') category?: string,
    @Query('limit') limit: string = '10',
    @Query('page') page: string = '1',
  ) {
    return this.eventsService.getEvents(category, parseInt(limit, 10), parseInt(page, 10));
  }

  @Get('trending')
  @ApiOperation({ summary: 'Lấy sự kiện nổi bật (trending) sắp diễn ra' })
  async getTrendingConcert() {
    return this.eventsService.getTrendingConcert();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết một sự kiện' })
  async getEventDetails(@Param('id') id: string) {
    return this.eventsService.getEventDetails(id);
  }

  @Get(':id/zones')
  @ApiOperation({ summary: 'Lấy danh sách các khu vực (Ticket Types) của sự kiện' })
  async getEventZones(@Param('id') id: string) {
    return this.eventsService.getEventZones(id);
  }

  @Get(':id/zones/:zoneId/seats')
  @ApiOperation({ summary: 'Lấy danh sách các ghế ngồi của một khu vực' })
  async getZoneSeats(@Param('id') eventId: string, @Param('zoneId') zoneId: string) {
    return this.eventsService.getZoneSeats(eventId, zoneId);
  }
}
