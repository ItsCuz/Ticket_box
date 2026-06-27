import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '../../../core/common/constants/permissions.constants';
import type { UserContext } from '../../../core/common/types/user-context.type';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import { RequirePermissions } from '../../../core/gateway/decorators/require-permissions.decorator';
import { CreateSeatBatchDto } from './dto/create-seat-batch.dto';
import { LayoutService } from './layout.service';

@ApiTags('Organizer Layout')
@ApiBearerAuth()
@Controller('organizer/concerts/:concertId/ticket-types/:ticketTypeId/seats')
export class LayoutController {
  constructor(private readonly layoutService: LayoutService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.EVENT_CREATE)
  @ApiOperation({ summary: 'List seats of a seating zone in an owned concert' })
  async findSeats(
    @CurrentUser() user: UserContext,
    @Param('concertId', ParseUUIDPipe) concertId: string,
    @Param('ticketTypeId', ParseUUIDPipe) ticketTypeId: string,
  ) {
    return {
      success: true,
      data: await this.layoutService.findSeats(
        user.sub,
        concertId,
        ticketTypeId,
      ),
    };
  }

  @Post('batch')
  @RequirePermissions(PERMISSIONS.EVENT_CONFIG_LAYOUT)
  @ApiOperation({ summary: 'Generate a batch of seats for a seating zone' })
  async createSeatBatch(
    @CurrentUser() user: UserContext,
    @Param('concertId', ParseUUIDPipe) concertId: string,
    @Param('ticketTypeId', ParseUUIDPipe) ticketTypeId: string,
    @Body() dto: CreateSeatBatchDto,
  ) {
    return {
      success: true,
      data: await this.layoutService.createSeatBatch(
        user.sub,
        concertId,
        ticketTypeId,
        dto,
      ),
    };
  }
}
