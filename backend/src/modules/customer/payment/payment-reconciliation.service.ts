import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../../core/database/prisma.service';

@Injectable()
export class PaymentReconciliationService {
  private readonly logger = new Logger(PaymentReconciliationService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('0 */5 * * * *')
  async reconcilePendingPayments() {
    this.logger.log('Starting payment reconciliation cycle...');

    // Find payments that are INITIATED, PENDING, or TIMEOUT and older than 10 minutes
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

    const pendingPayments = await this.prisma.payment.findMany({
      where: {
        status: { in: ['INITIATED', 'PENDING', 'TIMEOUT'] },
        created_at: { lt: tenMinutesAgo },
      },
    });

    if (pendingPayments.length === 0) {
      this.logger.log('No pending payments to reconcile.');
      return;
    }

    for (const payment of pendingPayments) {
      try {
        this.logger.log(
          `Reconciling payment ${payment.id} for order ${payment.order_id}`,
        );

        // 1. Ping Payment Gateway via an API call (simulated)
        const gatewayStatus = await this.queryGatewayStatus(
          payment.provider,
          payment.order_id,
        );

        // 2. Update status based on response
        if (gatewayStatus === 'SUCCEEDED') {
          await this.prisma.$transaction(async (tx) => {
            await tx.payment.update({
              where: { id: payment.id },
              data: { status: 'SUCCEEDED' },
            });
            await tx.order.update({
              where: { id: payment.order_id },
              data: { status: 'PAID' },
            });
          });
          this.logger.log(`Payment ${payment.id} marked as SUCCEEDED.`);
        } else if (gatewayStatus === 'FAILED') {
          await this.prisma.$transaction(async (tx) => {
            await tx.payment.update({
              where: { id: payment.id },
              data: { status: 'FAILED' },
            });
            await tx.order.update({
              where: { id: payment.order_id },
              data: { status: 'FAILED' },
            });
          });
          this.logger.log(`Payment ${payment.id} marked as FAILED.`);
        } else {
          // Still pending, leave for next cycle
          this.logger.log(`Payment ${payment.id} is still PENDING at gateway.`);
        }
      } catch (error: any) {
        this.logger.error(
          `Failed to reconcile payment ${payment.id}: ${error.message}`,
        );
      }
    }
  }

  private async queryGatewayStatus(
    provider: string,
    orderId: string,
  ): Promise<'SUCCEEDED' | 'FAILED' | 'PENDING'> {
    // In a real application, make HTTP request to MoMo / VNPay
    // Example: axios.post('https://api.momo.vn/v2/gateway/api/query', ...)

    // Simulating gateway response
    const rand = Math.random();
    if (rand < 0.6) return 'SUCCEEDED';
    if (rand < 0.9) return 'FAILED';
    return 'PENDING';
  }
}
