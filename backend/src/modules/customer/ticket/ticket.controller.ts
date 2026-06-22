import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TicketService } from './ticket.service';
import { JwtAuthGuard } from '../../../core/gateway/guards/jwt-auth.guard';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import type { UserContext } from '../../../core/common/types/user-context.type';

@ApiTags('Customer - Ticket')
@Controller('customer/tickets')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TicketController {
  constructor(private readonly ticketService: TicketService) {}

  @Get()
  @ApiOperation({ summary: 'Get current user tickets' })
  async getMyTickets(@CurrentUser() user: UserContext) {
    const tickets = await this.ticketService.getMyTickets(user.sub);
    return { success: true, data: tickets };
  }
}
