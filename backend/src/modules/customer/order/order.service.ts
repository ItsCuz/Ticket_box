import {
  Injectable,
  Logger,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { RedisService } from '../../../core/redis/redis.service';
import {
  REDIS_KEYS,
  REDIS_TTL,
} from '../../../core/redis/redis-keys.constants';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  async createOrder(
    userId: string,
    concertId: string,
    seatIds: string[],
    ticketTypeId: string,
    idempotencyKey: string,
  ) {
    if (!seatIds || seatIds.length === 0) {
      throw new BadRequestException('Seat IDs are required');
    }

    const acquiredLocks: string[] = [];

    try {
      // 1. Acquire Redis Locks for all seats
      for (const seatId of seatIds) {
        const lockKey = REDIS_KEYS.SEAT_LOCK(seatId);
        const lockResult = await this.redisService.lockSeat(
          lockKey,
          userId,
          REDIS_TTL.SEAT_LOCK,
        );

        if (lockResult !== 'OK') {
          throw new ConflictException(
            `Seat ${seatId} is already locked or booked.`,
          );
        }
        acquiredLocks.push(lockKey);
      }

      // 2. Database Transaction (ReadCommitted implicitly used by Prisma $transaction)
      const order = await this.prisma.$transaction(async (tx) => {
        // a. Verify seats are still AVAILABLE in DB
        const seats = await tx.seat.findMany({
          where: { id: { in: seatIds } },
        });

        if (seats.length !== seatIds.length) {
          throw new BadRequestException('Some seats do not exist');
        }

        const unavailableSeats = seats.filter((s) => s.status !== 'AVAILABLE');
        if (unavailableSeats.length > 0) {
          throw new ConflictException('Some seats have already been booked.');
        }

        // Calculate amount (simplified, assume ticket_type price)
        const ticketType = await tx.ticketType.findUnique({
          where: { id: ticketTypeId },
        });
        if (!ticketType) throw new BadRequestException('Invalid ticket type');

        const totalAmount = Number(ticketType.price) * seatIds.length;
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

        // b. Create Order
        const newOrder = await tx.order.create({
          data: {
            user_id: userId,
            concert_id: concertId,
            status: 'PENDING',
            total_amount: totalAmount,
            idempotency_key: idempotencyKey,
            expires_at: expiresAt,
          },
        });

        // c. Create OrderItems & update Seat status
        for (const seat of seats) {
          await tx.orderItem.create({
            data: {
              order_id: newOrder.id,
              ticket_type_id: ticketTypeId,
              seat_id: seat.id,
              unit_price: ticketType.price,
              status: 'RESERVED',
            },
          });

          await tx.seat.update({
            where: { id: seat.id },
            data: { status: 'RESERVED' },
          });

          // Update seat cache incrementally
          await this.redisService.updateSeatStatus(
            concertId,
            seat.seat_code,
            'RESERVED',
          );
        }

        return newOrder;
      });

      return order;
    } catch (error) {
      // 3. Rollback Redis Locks on failure
      for (const lockKey of acquiredLocks) {
        await this.redisService.releaseSeatLock(lockKey);
      }
      this.logger.warn(
        `Failed to create order for user ${userId}. Locks released.`,
      );
      throw error;
    }
  }
}
