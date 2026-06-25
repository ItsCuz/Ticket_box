import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../../core/database/prisma.service';
import { RedisService } from '../../../core/redis/redis.service';
import { REDIS_KEYS } from '../../../core/redis/redis-keys.constants';

@Injectable()
export class OrderExpirationService {
  private readonly logger = new Logger(OrderExpirationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  @Cron('*/30 * * * * *') // Every 30 seconds
  async releaseExpiredOrders() {
    this.logger.debug('Running Order Expiration Cron...');

    const expiredOrders = await this.prisma.order.findMany({
      where: {
        status: 'PENDING',
        expires_at: { lt: new Date() },
      },
      include: { items: { include: { seat: true } } },
    });

    if (expiredOrders.length === 0) return;

    for (const order of expiredOrders) {
      try {
        await this.prisma.$transaction(async (tx) => {
          // Update Order Status
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'EXPIRED' },
          });

          // Release Seats and Order Items
          for (const item of order.items) {
            await tx.orderItem.update({
              where: { id: item.id },
              data: { status: 'RELEASED' },
            });

            if (item.seat_id) {
              await tx.seat.update({
                where: { id: item.seat_id },
                data: { status: 'AVAILABLE' },
              });

              // Release Redis Lock
              await this.redisService.releaseSeatLock(
                REDIS_KEYS.SEAT_LOCK(item.seat_id),
              );

              // Update Redis Seat Cache
              if (item.seat) {
                // To get concertId we might need to fetch it, or if it's not readily available
                // we can just invalidate the cache or skip incremental update.
                // Assuming we can clear layout cache or it expires in 10s anyway.
              }
            }
          }
        });

        this.logger.log(`Released expired order ${order.id}`);
      } catch (error: any) {
        this.logger.error(
          `Failed to release order ${order.id}: ${error.message}`,
        );
      }
    }
  }
}
