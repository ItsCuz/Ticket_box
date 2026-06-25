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
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: [String] })
  @ApiQuery({ name: 'location', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: [String] })
  @ApiQuery({ name: 'minPrice', required: false, type: String })
  @ApiQuery({ name: 'maxPrice', required: false, type: String })
  @ApiQuery({ name: 'dateFrom', required: false, type: String })
  @ApiQuery({ name: 'dateTo', required: false, type: String })
  @ApiQuery({ name: 'sort', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'page', required: false, type: Number })
  async getEvents(
    @Query('q') q?: string,
    @Query('category') category?: string | string[],
    @Query('location') location?: string,
    @Query('status') status?: string | string[],
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('sort') sort?: string,
    @Query('limit') limit: string = '10',
    @Query('page') page: string = '1',
  ) {
    return this.eventsService.getEvents({
      q,
      category,
      location,
      status,
      minPrice,
      maxPrice,
      dateFrom,
      dateTo,
      sort,
      limit: parseInt(limit, 10),
      page: parseInt(page, 10),
    });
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
  @ApiOperation({
    summary: 'Lấy danh sách các khu vực (Ticket Types) của sự kiện',
  })
  async getEventZones(@Param('id') id: string) {
    return this.eventsService.getEventZones(id);
  }

  @Get(':id/zones/:zoneId/seats')
  @ApiOperation({ summary: 'Lấy danh sách các ghế ngồi của một khu vực' })
  async getZoneSeats(
    @Param('id') eventId: string,
    @Param('zoneId') zoneId: string,
  ) {
    return this.eventsService.getZoneSeats(eventId, zoneId);
  }
}
