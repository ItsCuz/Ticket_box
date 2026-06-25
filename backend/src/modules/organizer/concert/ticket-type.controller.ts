import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '../../../core/common/constants/permissions.constants';
import type { UserContext } from '../../../core/common/types/user-context.type';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import { RequirePermissions } from '../../../core/gateway/decorators/require-permissions.decorator';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';
import { TicketTypeService } from './ticket-type.service';

@ApiTags('Organizer Ticket Types')
@ApiBearerAuth()
@Controller('organizer/concerts/:concertId/ticket-types')
export class TicketTypeController {
  constructor(private readonly ticketTypeService: TicketTypeService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.EVENT_UPDATE_OWN)
  @ApiOperation({ summary: 'Create a ticket type for an owned concert' })
  async create(
    @CurrentUser() user: UserContext,
    @Param('concertId', ParseUUIDPipe) concertId: string,
    @Body() dto: CreateTicketTypeDto,
  ) {
    return {
      success: true,
      data: await this.ticketTypeService.create(user.sub, concertId, dto),
    };
  }

  @Get()
  @RequirePermissions(PERMISSIONS.EVENT_CREATE)
  @ApiOperation({ summary: 'List ticket types of an owned concert' })
  async findAll(
    @CurrentUser() user: UserContext,
    @Param('concertId', ParseUUIDPipe) concertId: string,
  ) {
    return {
      success: true,
      data: await this.ticketTypeService.findAll(user.sub, concertId),
    };
  }

  @Patch(':ticketTypeId')
  @RequirePermissions(PERMISSIONS.EVENT_UPDATE_OWN)
  @ApiOperation({ summary: 'Update a ticket type of an owned concert' })
  async update(
    @CurrentUser() user: UserContext,
    @Param('concertId', ParseUUIDPipe) concertId: string,
    @Param('ticketTypeId', ParseUUIDPipe) ticketTypeId: string,
    @Body() dto: UpdateTicketTypeDto,
  ) {
    return {
      success: true,
      data: await this.ticketTypeService.update(
        user.sub,
        concertId,
        ticketTypeId,
        dto,
      ),
    };
  }

  @Delete(':ticketTypeId')
  @RequirePermissions(PERMISSIONS.EVENT_DELETE_OWN)
  @ApiOperation({ summary: 'Delete an unused ticket type of an owned concert' })
  async remove(
    @CurrentUser() user: UserContext,
    @Param('concertId', ParseUUIDPipe) concertId: string,
    @Param('ticketTypeId', ParseUUIDPipe) ticketTypeId: string,
  ) {
    return {
      success: true,
      data: await this.ticketTypeService.remove(
        user.sub,
        concertId,
        ticketTypeId,
      ),
    };
  }
}
