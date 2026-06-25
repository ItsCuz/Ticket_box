import {
  Controller,
  Get,
  Post,
  Body,
  Headers,
  Req,
  Param,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';

@ApiTags('Customer - Order')
@ApiBearerAuth()
@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get('limits/:concertId')
  @ApiOperation({ summary: 'Get user ticket limits for a concert' })
  async getTicketLimits(
    @Req() req: any,
    @Param('concertId') concertId: string,
  ) {
    const userId = req.user.sub || req.user.id;
    const purchased = await this.orderService.getUserPurchasedTicketsCount(userId, concertId);
    return { success: true, data: { maxAllowed: 2, purchased } }; // maxAllowed is 2 by default
  }

  @Post()
  @ApiOperation({ summary: 'Create a new order and reserve seats' })
  @ApiHeader({
    name: 'idempotency-key',
    description: 'Unique key to prevent duplicate orders',
    required: true,
  })
  async createOrder(
    @Req() req: any,
    @Body() body: CreateOrderDto,
    @Headers('idempotency-key') idempotencyKey: string,
  ) {
    const userId = req.user.sub || req.user.id;
    const order = await this.orderService.createOrder(
      userId,
      body.concertId,
      body.seatIds,
      body.ticketTypeId || '',
      idempotencyKey,
    );

    return {
      success: true,
      data: order,
    };
  }
}
