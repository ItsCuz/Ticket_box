import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '../../../core/common/constants/permissions.constants';
import type { UserContext } from '../../../core/common/types/user-context.type';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import { RequirePermissions } from '../../../core/gateway/decorators/require-permissions.decorator';
import { OrderQueryDto } from './dto/order-query.dto';
import { OrganizerOrderService } from './order.service';

@ApiTags('Organizer Orders')
@ApiBearerAuth()
@Controller('organizer/orders')
export class OrganizerOrderController {
  constructor(private readonly orderService: OrganizerOrderService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.TICKET_VIEW_SALES_OWN)
  @ApiOperation({ summary: 'List orders from concerts owned by organizer' })
  async findAll(
    @CurrentUser() user: UserContext,
    @Query() query: OrderQueryDto,
  ) {
    return {
      success: true,
      data: await this.orderService.findAll(user.sub, query),
    };
  }
}
