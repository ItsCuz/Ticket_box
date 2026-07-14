import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import CircuitBreaker from 'opossum';
import { PrismaService } from '../../../core/database/prisma.service';
import axios, { AxiosError } from 'axios';
import { NotificationChannel, NotificationType } from '@prisma/client';
import { NotificationQueueService } from '../../../core/notification/notification-queue.service';

export interface PaymentResult {
  status: 'SUCCEEDED' | 'FAILED' | 'RECONCILE_PENDING' | 'REDIRECT';
  transactionId?: string;
  gateway?: string;
  message?: string;
  redirectUrl?: string;
  availableGateways?: string[];
}

export interface GatewayStatusResponse {
  momo: string;
  vnpay: string;
  asynchronousPaymentMode: boolean;
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  // Circuit breakers for each payment provider
  private readonly momoBreaker: CircuitBreaker;
  private readonly vnpayBreaker: CircuitBreaker;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationQueue: NotificationQueueService,
  ) {
    const breakerOptions = {
      timeout: 5000, // If function takes longer than 5 seconds, trigger a failure
      errorThresholdPercentage: 50, // When 50% of requests fail, open the circuit
      resetTimeout: 30000, // After 30 seconds, try again
    };

    // Initialize Momo circuit breaker
    this.momoBreaker = new CircuitBreaker(
      this.callMomoGateway.bind(this),
      breakerOptions,
    );
    this.setupBreakerEvents(this.momoBreaker, 'MoMo');

    // Initialize VNPay circuit breaker
    this.vnpayBreaker = new CircuitBreaker(
      this.callVnpayGateway.bind(this),
      breakerOptions,
    );
    this.setupBreakerEvents(this.vnpayBreaker, 'VNPay');
  }

  private setupBreakerEvents(breaker: CircuitBreaker, provider: string) {
    breaker.on('open', () =>
      this.logger.warn(`Circuit breaker for ${provider} is OPEN`),
    );
    breaker.on('halfOpen', () =>
      this.logger.log(`Circuit breaker for ${provider} is HALF-OPEN`),
    );
    breaker.on('close', () =>
      this.logger.log(`Circuit breaker for ${provider} is CLOSED`),
    );
  }

  getGatewayStatus(): GatewayStatusResponse {
    return {
      momo: this.momoBreaker.opened
        ? 'OPEN'
        : this.momoBreaker.halfOpen
          ? 'HALF_OPEN'
          : 'CLOSED',
      vnpay: this.vnpayBreaker.opened
        ? 'OPEN'
        : this.vnpayBreaker.halfOpen
          ? 'HALF_OPEN'
          : 'CLOSED',
      asynchronousPaymentMode:
        this.momoBreaker.opened || this.vnpayBreaker.opened,
    };
  }

  getAvailableGateways(): string[] {
    const available = [];
    if (!this.momoBreaker.opened) available.push('MOMO');
    if (!this.vnpayBreaker.opened) available.push('VNPAY');
    return available;
  }

  async initiatePayment(
    orderId: string,
    provider: 'MOMO' | 'VNPAY',
    amount: number,
    frontendUrl?: string,
  ): Promise<PaymentResult> {
    if (!frontendUrl) {
      frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
    }

    const available = this.getAvailableGateways();
    if (!available.includes(provider)) {
      return {
        status: 'FAILED',
        message: `${provider} gateway is currently down.`,
        availableGateways: available,
      };
    }

    try {
      // Find the order to get concertId
      const order = await this.prisma.order.findUnique({
        where: { id: orderId },
        select: { concert_id: true },
      });
      const concertId = order?.concert_id || '';

      const breaker =
        provider === 'MOMO' ? this.momoBreaker : this.vnpayBreaker;
      // Execute the request through the circuit breaker
      // The backoff retry is handled INSIDE the breaker action methods.
      const result: any = await breaker.fire({
        orderId,
        amount,
        frontendUrl,
        concertId,
      });

      return {
        status: 'REDIRECT',
        redirectUrl: result.redirectUrl,
        gateway: provider,
      };
    } catch (error: any) {
      if (error instanceof AxiosError && error.code === 'ECONNABORTED') {
        // Timeout handling -> No retry, mark as pending for async reconcile
        this.logger.warn(
          `Payment to ${provider} for order ${orderId} timed out. Marking for reconciliation.`,
        );

        await this.prisma.payment.create({
          data: {
            order_id: orderId,
            amount: amount,
            status: 'TIMEOUT',
            provider: provider,
          },
        });

        return {
          status: 'RECONCILE_PENDING',
          gateway: provider,
          message:
            'Payment request timed out. We will verify the status shortly.',
        };
      }

      this.logger.error(`Payment to ${provider} failed: ${error.message}`);
      return {
        status: 'FAILED',
        gateway: provider,
        message: 'Payment failed due to an error.',
        availableGateways: this.getAvailableGateways(),
      };
    }
  }

  private async callMomoGateway(payload: any): Promise<any> {
    return this.executeWithRetry(
      async () => {
        // Simulated gateway call
        if (Math.random() < 0.1)
          throw new AxiosError('Connection refused', 'ECONNREFUSED');
        if (Math.random() < 0.05)
          throw new AxiosError('Timeout', 'ECONNABORTED');
        return {
          redirectUrl: `${payload.frontendUrl}/payment/mock?provider=MOMO&orderId=${payload.orderId}&amount=${payload.amount}&concertId=${payload.concertId}`,
        };
      },
      2,
      500,
    );
  }

  private async callVnpayGateway(payload: any): Promise<any> {
    return this.executeWithRetry(
      async () => {
        // Simulated gateway call
        if (Math.random() < 0.1)
          throw new AxiosError('Connection refused', 'ECONNREFUSED');
        if (Math.random() < 0.05)
          throw new AxiosError('Timeout', 'ECONNABORTED');
        return {
          redirectUrl: `${payload.frontendUrl}/payment/mock?provider=VNPAY&orderId=${payload.orderId}&amount=${payload.amount}&concertId=${payload.concertId}`,
        };
      },
      2,
      500,
    );
  }

  /**
   * Executes a function with Exponential Backoff + Full Jitter.
   * Only retries on 5xx or Connection Errors. NO retry for Timeout.
   */
  private async executeWithRetry<T>(
    fn: () => Promise<T>,
    maxRetries: number,
    baseDelayMs: number,
  ): Promise<T> {
    let attempt = 0;
    while (true) {
      try {
        return await fn();
      } catch (error) {
        attempt++;
        if (attempt > maxRetries) {
          throw error;
        }

        if (error instanceof AxiosError) {
          // Timeout -> Don't retry, throw immediately
          if (error.code === 'ECONNABORTED') {
            throw error;
          }
          // Only retry on 5xx or network errors
          if (error.response && error.response.status < 500) {
            throw error;
          }
        }

        // Calculate backoff with full jitter
        // Wait = Random(0, baseDelay * 2^attempt)
        const maxBackoff = baseDelayMs * Math.pow(2, attempt);
        const waitTime = Math.random() * maxBackoff;

        this.logger.warn(
          `Retry attempt ${attempt}/${maxRetries} after ${Math.round(waitTime)}ms`,
        );
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
  }

  async processWebhook(provider: string, payload: any) {
    const { orderId, status } = payload;

    await this.prisma.$transaction(async (tx) => {
      // Find order and acquire lock
      const orders = await tx.$queryRaw<
        any[]
      >`SELECT * FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
      if (!orders || orders.length === 0) {
        throw new HttpException('Order not found', HttpStatus.NOT_FOUND);
      }

      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order || order.status !== 'PENDING') {
        // Idempotency: if already processed, ignore
        return;
      }

      if (status === 'SUCCESS') {
        await tx.order.update({
          where: { id: orderId },
          data: { status: 'PAID' },
        });

        for (const item of order.items) {
          if (item.seat_id) {
            await tx.seat.update({
              where: { id: item.seat_id },
              data: { status: 'SOLD' },
            });
            await tx.orderItem.update({
              where: { id: item.id },
              data: { status: 'PAID' },
            });
            await tx.ticket.create({
              data: {
                order_id: order.id,
                order_item_id: item.id,
                seat_id: item.seat_id,
                ticket_type_id: item.ticket_type_id,
                user_id: order.user_id,
                concert_id: order.concert_id,
                status: 'VALID',
                qr_token_hash: `qr-${Date.now()}-${item.id}`,
              },
            });
          }
        }
      } else {
        await tx.order.update({
          where: { id: orderId },
          data: { status: 'CANCELLED' },
        });
        for (const item of order.items) {
          if (item.seat_id) {
            await tx.seat.update({
              where: { id: item.seat_id },
              data: { status: 'AVAILABLE' },
            });
            await tx.orderItem.update({
              where: { id: item.id },
              data: { status: 'CANCELLED' },
            });
          }
        }
      }
    });

    if (status === 'SUCCESS') {
      try {
        const createdTickets = await this.prisma.ticket.findMany({
          where: { order_id: orderId },
          include: { user: true, concert: true, seat: true },
        });

        for (const ticket of createdTickets) {
          if (!ticket.user) continue;

          const payloadData = {
            concertTitle: ticket.concert?.title || 'Sự kiện TicketBox',
            venue: ticket.concert?.venue_name || 'Nhà hát TicketBox',
            showtime: ticket.concert?.starts_at
              ? new Date(ticket.concert.starts_at).toLocaleString('vi-VN')
              : 'Sắp diễn ra',
            seatCode: ticket.seat?.seat_code || 'Chung',
            ticketCode: ticket.id,
            qrHash: ticket.qr_token_hash || `TB-QR-${ticket.id}`,
          };

          await this.notificationQueue.publish({
            userId: ticket.user_id,
            concertId: ticket.concert_id,
            orderId: orderId,
            ticketId: ticket.id,
            channel: NotificationChannel.IN_APP,
            type: NotificationType.TICKET_CONFIRMATION,
            recipient: ticket.user.id,
            subject: `🎉 Bạn đã đặt thành công vé sự kiện "${ticket.concert?.title || ''}"`,
            payload: payloadData,
          });

          if (ticket.user.email) {
            await this.notificationQueue.publish({
              userId: ticket.user_id,
              concertId: ticket.concert_id,
              orderId: orderId,
              ticketId: ticket.id,
              channel: NotificationChannel.EMAIL,
              type: NotificationType.TICKET_CONFIRMATION,
              recipient: ticket.user.email,
              subject: `🎉 [TicketBox] Xác nhận đặt vé thành công - E-Ticket "${ticket.concert?.title || ''}"`,
              payload: payloadData,
            });
          }
        }
      } catch (notifErr: any) {
        this.logger.error(`Error dispatching ticket confirmation notifications: ${notifErr.message}`, notifErr.stack);
      }
    }
  }
}
