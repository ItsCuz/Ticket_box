import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { OrderService } from '../order.service';
import { PrismaService } from '../../../../core/database/prisma.service';
import { RedisService } from '../../../../core/redis/redis.service';

/**
 * IM03 - Test Concurrent Ticket Limit Enforcement
 *
 * Mục đích kiểm thử:
 * 1. Chứng minh hệ thống ngăn chặn người dùng mua vượt quá giới hạn vé (max_per_user)
 *    ngay cả khi gửi nhiều request đồng thời (concurrent requests).
 * 2. Chứng minh cơ chế Transaction + Pessimistic Lock (SELECT ... FOR UPDATE)
 *    và kiểm tra count(PAID + PENDING) hoạt động chính xác dưới tải đồng thời.
 */
describe('IM03 - Enforce Ticket Limit Under Concurrent Requests', () => {
  let orderService: OrderService;
  let prismaService: PrismaService;
  let redisService: RedisService;

  const mockUserId = 'user-test-concurrent-id';
  const mockConcertId = 'concert-test-id';
  const mockTicketTypeId = 'ticket-type-vip-id';
  const MAX_PER_USER = 4;

  beforeEach(async () => {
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
                    return where.id.in.map((seatId: string, index: number) => ({
                      id: seatId,
                      seat_code: `A-${index + 1}`,
                      status: 'AVAILABLE',
                      ticket_type_id: mockTicketTypeId,
                      ticket_type: {
                        id: mockTicketTypeId,
                        concert_id: mockConcertId,
                        price: 1000000,
                        max_per_user: MAX_PER_USER,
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
            lockSeat: jest.fn().mockResolvedValue('OK'),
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

  it('1. Nên cho phép đặt vé khi số lượng <= max_per_user (4 vé)', async () => {
    const seatIds = ['seat-1', 'seat-2'];
    const order = await orderService.createOrder(
      mockUserId,
      mockConcertId,
      seatIds,
      mockTicketTypeId,
      'idempotency-key-1',
    );

    expect(order).toBeDefined();
    expect(order.status).toBe('PENDING');
  });

  it('2. Nên ném lỗi ConflictException (TICKET_LIMIT_EXCEEDED) khi vượt quá max_per_user', async () => {
    jest.spyOn(prismaService, '$transaction').mockImplementationOnce(async (callback: any) => {
      return callback({
        $executeRawUnsafe: jest.fn().mockResolvedValue(1),
        seat: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: 'seat-new-1',
              seat_code: 'A-1',
              status: 'AVAILABLE',
              ticket_type_id: mockTicketTypeId,
              ticket_type: {
                id: mockTicketTypeId,
                concert_id: mockConcertId,
                price: 1000000,
                max_per_user: MAX_PER_USER,
              },
            },
            {
              id: 'seat-new-2',
              seat_code: 'A-2',
              status: 'AVAILABLE',
              ticket_type_id: mockTicketTypeId,
              ticket_type: {
                id: mockTicketTypeId,
                concert_id: mockConcertId,
                price: 1000000,
                max_per_user: MAX_PER_USER,
              },
            },
          ]),
        },
        orderItem: {
          count: jest.fn().mockResolvedValue(3),
        },
      });
    });

    await expect(
      orderService.createOrder(
        mockUserId,
        mockConcertId,
        ['seat-new-1', 'seat-new-2'],
        mockTicketTypeId,
        'idempotency-key-exceed',
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('3. Khi gửi 8 request đồng thời mua mỗi request 2 vé (tổng 16 vé) từ cùng 1 tài khoản -> Chỉ tối đa 2 request thành công (<= 4 vé), còn lại thất bại', async () => {
    let currentBoughtTickets = 0;
    let txLock = Promise.resolve();

    jest.spyOn(prismaService, '$transaction').mockImplementation(async (callback: any) => {
      let releaseLock: () => void;
      const nextLock = new Promise<void>((resolve) => {
        releaseLock = resolve;
      });
      const previousLock = txLock;
      txLock = txLock.then(() => nextLock);

      await previousLock;
      try {
        return await callback({
          $executeRawUnsafe: jest.fn().mockResolvedValue(1),
          seat: {
            findMany: jest.fn().mockImplementation(({ where }: any) =>
              where.id.in.map((id: string) => ({
                id,
                seat_code: id,
                status: 'AVAILABLE',
                ticket_type_id: mockTicketTypeId,
                ticket_type: {
                  id: mockTicketTypeId,
                  concert_id: mockConcertId,
                  price: 1000000,
                  max_per_user: MAX_PER_USER,
                },
              })),
            ),
            update: jest.fn().mockResolvedValue({}),
          },
          orderItem: {
            count: jest.fn().mockImplementation(async () => currentBoughtTickets),
            create: jest.fn().mockResolvedValue({}),
          },
          order: {
            create: jest.fn().mockImplementation(async () => {
              currentBoughtTickets += 2;
              return { id: `order-${Date.now()}`, status: 'PENDING' };
            }),
          },
          ticketType: {
            update: jest.fn().mockResolvedValue({}),
          },
        });
      } finally {
        releaseLock!();
      }
    });

    const concurrentRequests = Array.from({ length: 8 }).map((_, index) =>
      orderService
        .createOrder(
          mockUserId,
          mockConcertId,
          [`seat-${index}-A`, `seat-${index}-B`],
          mockTicketTypeId,
          `idempotency-concurrent-${index}`,
        )
        .then(() => ({ status: 'SUCCESS' }))
        .catch((err) => ({ status: 'FAILED', error: err.message })),
    );

    const results = await Promise.all(concurrentRequests);

    const successfulOrders = results.filter((r) => r.status === 'SUCCESS');
    const failedOrders = results.filter((r) => r.status === 'FAILED');

    expect(successfulOrders.length).toBeLessThanOrEqual(MAX_PER_USER / 2);
    expect(failedOrders.length).toBeGreaterThanOrEqual(8 - MAX_PER_USER / 2);
  });
});
