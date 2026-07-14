import {
  Injectable,
  Logger,
  ConflictException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { RedisService } from '../../../core/redis/redis.service';
import {
  REDIS_KEYS,
  REDIS_TTL,
} from '../../../core/redis/redis-keys.constants';
import { Prisma } from '@prisma/client';
import { createHash } from 'crypto';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  async getUserPurchasedTicketsCount(
    userId: string,
    concertId: string,
    ticketTypeId?: string,
  ): Promise<number> {
    const existingOrders = await this.prisma.orderItem.count({
      where: {
        ...(ticketTypeId ? { ticket_type_id: ticketTypeId } : {}),
        order: {
          user_id: userId,
          concert_id: concertId,
          OR: [
            { status: 'PAID' },
            { 
              status: 'PENDING',
              expires_at: { gt: new Date() }
            }
          ]
        }
      }
    });
    return existingOrders;
  }

  async getTicketMaxPerUser(
    concertId: string,
    ticketTypeId?: string,
  ): Promise<number> {
    if (ticketTypeId) {
      const ticketType = await this.prisma.ticketType.findFirst({
        where: {
          id: ticketTypeId,
          concert_id: concertId,
        },
        select: { max_per_user: true },
      });

      if (!ticketType) {
        throw new BadRequestException('Ticket type not found for this concert');
      }

      return ticketType.max_per_user;
    }

    const ticketTypes = await this.prisma.ticketType.findMany({
      where: { concert_id: concertId },
      select: { max_per_user: true },
    });

    if (ticketTypes.length === 0) return 2;

    return Math.min(...ticketTypes.map((ticketType) => ticketType.max_per_user));
  }

  async createOrder(
    userId: string,
    concertId: string,
    seatIds: string[],
    ticketTypeId: string,
    idempotencyKey: string,
  ) {
    if (!idempotencyKey || idempotencyKey === 'undefined' || idempotencyKey === 'null') {
      throw new BadRequestException(`Invalid idempotency-key header: ${idempotencyKey}`);
    }

    if (!seatIds || seatIds.length === 0) {
      throw new BadRequestException('Seat IDs are required');
    }

    // Idempotency logic is handled globally by IdempotencyInterceptor

    const acquiredLocks: string[] = [];

    try {
      // 2. Validate Concert & Time
      const concert = await this.prisma.concert.findUnique({ where: { id: concertId } });
      if (!concert) throw new BadRequestException('Concert not found');
      if (concert.status !== 'PUBLISHED') throw new BadRequestException('Concert is not available for booking');
      
      const now = new Date();
      if (now < concert.sales_starts_at || now > concert.sales_ends_at) {
        throw new BadRequestException('Concert is not currently within the sales window');
      }

      // 3. Acquire Redis Seat Locks (Fast-Fail)
      for (const seatId of seatIds) {
        const lockKey = REDIS_KEYS.SEAT_LOCK(seatId);
        const lockResult = await this.redisService.lockSeat(
          lockKey,
          userId,
          REDIS_TTL.SEAT_LOCK,
        );

        if (lockResult !== 'OK') {
          throw new ConflictException(`Seat ${seatId} is already locked or booked.`);
        }
        acquiredLocks.push(lockKey);
      }

      // 4. Database Transaction
      const order = await this.prisma.$transaction(async (tx) => {
        // a. Pessimistic Locking: Lock the user to serialize concurrent order creation per user
        await tx.$executeRawUnsafe(`SELECT id FROM "users" WHERE id = '${userId}' FOR UPDATE`);

        // b. Pessimistic Locking: Lock the seats
        if (seatIds.length > 0) {
          const seatIdsStr = seatIds.map(id => `'${id}'`).join(',');
          await tx.$executeRawUnsafe(`SELECT id FROM "seats" WHERE id IN (${seatIdsStr}) FOR UPDATE`);
        }

        const seats = await tx.seat.findMany({
          where: { id: { in: seatIds } },
          include: { ticket_type: true },
        });

        if (seats.length !== seatIds.length) {
          throw new BadRequestException('Some seats do not exist');
        }

        if (seats.some(s => s.ticket_type.concert_id !== concertId)) {
           throw new BadRequestException('Some seats do not belong to this concert');
        }

        const unavailableSeats = seats.filter((s) => s.status !== 'AVAILABLE');
        if (unavailableSeats.length > 0) {
          throw new ConflictException('SEAT_NOT_AVAILABLE');
        }

        // b. Check max_per_user limit
        const ticketTypeCounts: Record<string, number> = {};
        for (const seat of seats) {
          ticketTypeCounts[seat.ticket_type_id] = (ticketTypeCounts[seat.ticket_type_id] || 0) + 1;
        }

        for (const [tId, count] of Object.entries(ticketTypeCounts)) {
           const ticketType = seats.find(s => s.ticket_type_id === tId)?.ticket_type;
           if (!ticketType) continue;

           const existingOrders = await tx.orderItem.count({
              where: {
                 order: {
                    user_id: userId,
                    OR: [
                      { status: 'PAID' },
                      { 
                        status: 'PENDING',
                        expires_at: { gt: new Date() }
                      }
                    ]
                 },
                 ticket_type_id: tId
              }
           });

           if (existingOrders + count > ticketType.max_per_user) {
              throw new ConflictException('TICKET_LIMIT_EXCEEDED');
           }
        }

        // c. Calculate amount and expiration
        let totalAmount = 0;
        for (const seat of seats) {
          totalAmount += Number(seat.ticket_type.price);
        }
        // 5 phút giữ chỗ
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); 

        // d. Create Order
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

        // e. Create OrderItems & update Seat status & TicketType reserved
        for (const seat of seats) {
          await tx.orderItem.create({
            data: {
              order_id: newOrder.id,
              ticket_type_id: seat.ticket_type_id,
              seat_id: seat.id,
              unit_price: seat.ticket_type.price,
              status: 'RESERVED',
            },
          });

          await tx.seat.update({
            where: { id: seat.id },
            data: { status: 'RESERVED' },
          });

          await tx.ticketType.update({
             where: { id: seat.ticket_type_id },
             data: { reserved_quantity: { increment: 1 } }
          });

          // Update seat cache incrementally
          await this.redisService.updateSeatStatus(
            concertId,
            seat.seat_code,
            'RESERVED',
          );
        }

        return newOrder;
      }, { timeout: 10000 }); 


      return order;
    } catch (error) {
      // Rollback Redis Locks on failure
      for (const lockKey of acquiredLocks) {
         await this.redisService.releaseSeatLock(lockKey);
      }

      this.logger.warn(`Failed to create order for user ${userId}. Locks released.`);
      
      // Auto-handle Prisma timeout error
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
         if (error.code === 'P2034' || error.code === 'P2028') { 
             throw new ConflictException('Hệ thống đang bận do lượng người truy cập quá cao, vui lòng thử lại.');
         }
      }
      
      throw error;
    }
  }
}
