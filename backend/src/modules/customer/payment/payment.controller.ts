import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { Public } from '../../../core/gateway/decorators/public.decorator';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
// import { WebhookSignatureGuard } from '../../../core/gateway/guards/webhook-signature.guard'; // disabled for mock

@ApiTags('Payment')
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Public()
  @Get('gateways/status')
  @ApiOperation({ summary: 'Get payment gateways circuit breaker status' })
  getGatewaysStatus() {
    return {
      success: true,
      data: this.paymentService.getGatewayStatus(),
    };
  }

  @Post('initiate')
  @ApiOperation({ summary: 'Initiate payment' })
  async initiatePayment(
    @Body() body: InitiatePaymentDto
  ) {
    const result = await this.paymentService.initiatePayment(
      body.orderId,
      body.provider,
      body.amount,
    );
    return { success: true, data: result };
  }

  @Public()
  // @UseGuards(WebhookSignatureGuard) // Disabled for mock
  @Post('webhook/:provider')
  @ApiOperation({ summary: 'Payment webhook from provider' })
  async handleWebhook(
    @Param('provider') provider: string,
    @Body() body: any
  ) {
    await this.paymentService.processWebhook(provider, body);
    return { success: true };
  }
}
