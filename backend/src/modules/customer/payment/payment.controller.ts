import { Controller, Get, Post, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { Public } from '../../../core/gateway/decorators/public.decorator';
import { WebhookSignatureGuard } from '../../../core/gateway/guards/webhook-signature.guard';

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

  @Public()
  @UseGuards(WebhookSignatureGuard)
  @Post('webhook/:provider')
  @ApiOperation({ summary: 'Payment webhook from provider' })
  async handleWebhook(@Param('provider') provider: string) {
    // Handling webhook from VNPAY/MoMo
    return { success: true };
  }
}
