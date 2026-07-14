import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { OrderService } from '../order.service';
import { PrismaService } from '../../../../core/database/prisma.service';
import { RedisService } from '../../../../core/redis/redis.service';

/**
 * IM11 - Concurrency Test & Oversell Prevention
 *
 * Mục đích kiểm thử:
 * 1. Chứng minh cơ chế Redis Seat Lock (Fast-Fail) ngăn chặn N người dùng mua cùng 1 ghế đồng thời -> Chỉ 1 người thành công.
 * 2. Chứng minh cơ chế Pessimistic DB Lock (SELECT ... FOR UPDATE) & Atomic Status Check từ chối ghế không khả dụng (SEAT_NOT_AVAILABLE).
 */
describe('IM11 - Prevent Overselling Last Ticket Under Concurrent Requests', () => {
  let orderService: OrderService;
  let prismaService: PrismaService;
  let redisService: RedisService;

  const mockConcertId = 'concert-oversell-test-id';
  const mockTicketTypeId = 'ticket-type-vip-id';
  const targetSeatId = 'seat-last-vip-A1';

  beforeEach(async () => {
    let seatOwnerUserId: string | null = null;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        {
          provide: PrismaService,
          useValue: {
            concert: {
              findUnique: jest.fn().mockResolvedValue({
                id: mockConcertId,
                status: 'PUBLISHED',
                sales_starts_at: new Date(Date.now() - 3600000),
                sales_ends_at: new Date(Date.now() + 3600000),
              }),
            },
            $transaction: jest.fn().mockImplementation(async (callback) => {
              return callback({
                $executeRawUnsafe: jest.fn().mockResolvedValue(1),
                seat: {
                  findMany: jest.fn().mockImplementation(({ where }) => {
                    return where.id.in.map((id: string) => ({
                      id,
                      seat_code: 'A-1',
                      status: 'AVAILABLE',
                      ticket_type_id: mockTicketTypeId,
                      ticket_type: {
                        id: mockTicketTypeId,
                        concert_id: mockConcertId,
                        price: 1000000,
                        max_per_user: 4,
                      },
                    }));
                  }),
                  update: jest.fn().mockResolvedValue({}),
                },
                orderItem: {
                  count: jest.fn().mockResolvedValue(0),
                  create: jest.fn().mockResolvedValue({}),
                },
                order: {
                  create: jest.fn().mockResolvedValue({
                    id: 'mock-order-id',
                    status: 'PENDING',
                  }),
                },
                ticketType: {
                  update: jest.fn().mockResolvedValue({}),
                },
              });
            }),
          },
        },
        {
          provide: RedisService,
          useValue: {
            // Atomic Lua script simulation: Only first caller gets 'OK'
            lockSeat: jest.fn().mockImplementation(async (key: string, userId: string) => {
              if (seatOwnerUserId === null) {
                seatOwnerUserId = userId;
                return 'OK';
              }
              return seatOwnerUserId; // Returns existing owner id -> fails lock check
            }),
            releaseSeatLock: jest.fn().mockResolvedValue(true),
            updateSeatStatus: jest.fn().mockResolvedValue(true),
          },
        },
      ],
    }).compile();

    orderService = moduleFixture.get<OrderService>(OrderService);
    prismaService = moduleFixture.get<PrismaService>(PrismaService);
    redisService = moduleFixture.get<RedisService>(RedisService);
  });

  it('1. Khi 10 người dùng gửi request mua CÙNG 1 GHẾ CUỐI CÙNG đồng thời -> Chỉ đúng 1 request thành công, 9 request bị chặn bởi Redis Lock', async () => {
    const concurrentUsers = Array.from({ length: 10 }).map((_, index) =>
      orderService
        .createOrder(
          `user-competitor-${index}`,
          mockConcertId,
          [targetSeatId],
          mockTicketTypeId,
          `idempotency-key-${index}`,
        )
        .then(() => ({ status: 'SUCCESS' }))
        .catch((err) => ({ status: 'FAILED', error: err.message })),
    );

    const results = await Promise.all(concurrentUsers);

    const successfulOrders = results.filter((r) => r.status === 'SUCCESS');
    const failedOrders = results.filter((r) => r.status === 'FAILED');

    expect(successfulOrders.length).toBe(1);
    expect(failedOrders.length).toBe(9);
    expect(failedOrders[0].error).toContain('is already locked or booked');
  });

  it('2. Nên từ chối đặt vé với ConflictException (SEAT_NOT_AVAILABLE) khi ghế trong DB đã bị mua hoặc không khả dụng', async () => {
    jest.spyOn(prismaService, '$transaction').mockImplementationOnce(async (callback: any) => {
      return callback({
        $executeRawUnsafe: jest.fn().mockResolvedValue(1),
        seat: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: targetSeatId,
              seat_code: 'A-1',
              status: 'RESERVED', // Ghế đã bị giữ chỗ/mua
              ticket_type_id: mockTicketTypeId,
              ticket_type: {
                id: mockTicketTypeId,
                concert_id: mockConcertId,
                price: 1000000,
                max_per_user: 4,
              },
            },
          ]),
        },
      });
    });

    await expect(
      orderService.createOrder(
        'user-latecomer',
        mockConcertId,
        [targetSeatId],
        mockTicketTypeId,
        'idempotency-latecomer',
      ),
    ).rejects.toThrow(ConflictException);
  });
});
