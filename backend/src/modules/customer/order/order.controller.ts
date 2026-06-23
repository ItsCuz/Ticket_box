import {
  Controller,
  Post,
  Body,
  Headers,
  Req,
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
