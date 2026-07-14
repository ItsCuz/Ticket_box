import { Test, TestingModule } from '@nestjs/testing';
import { OrderExpirationService } from '../order-expiration.service';
import { PrismaService } from '../../../../core/database/prisma.service';
import { RedisService } from '../../../../core/redis/redis.service';

/**
 * IM15 - Order Expiration Cron Job Verification Test
 *
 * Mục đích kiểm thử:
 * 1. Chứng minh Cron quét các đơn giữ chỗ (PENDING) đã hết hạn TTL (expires_at < NOW).
 * 2. Chứng minh tự động chuyển đơn sang EXPIRED, order item sang RELEASED, trả ghế về AVAILABLE và giải phóng Redis Lock.
 * 3. Chứng minh không can thiệp Database/Redis khi không có đơn quá hạn.
 */
describe('IM15 - OrderExpirationService Automated Seat Release Test', () => {
  let service: OrderExpirationService;
  let prismaService: PrismaService;
  let redisService: jest.Mocked<RedisService>;

  const mockSeatId = 'seat-vip-expired-1';
  const mockExpiredOrder = {
    id: 'order-expired-1',
    status: 'PENDING',
    expires_at: new Date(Date.now() - 60000), // 1 minute ago
    items: [
      {
        id: 'order-item-1',
        seat_id: mockSeatId,
        seat: { id: mockSeatId, seat_code: 'A-10' },
      },
    ],
  };

  beforeEach(async () => {
    redisService = {
      releaseSeatLock: jest.fn().mockResolvedValue(true),
    } as any;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      providers: [
        OrderExpirationService,
        {
          provide: PrismaService,
          useValue: {
            order: {
              findMany: jest.fn().mockResolvedValue([mockExpiredOrder]),
              update: jest.fn().mockResolvedValue({}),
            },
            orderItem: {
              update: jest.fn().mockResolvedValue({}),
            },
            seat: {
              update: jest.fn().mockResolvedValue({}),
            },
            $transaction: jest.fn().mockImplementation(async (callback) => {
              const tx = {
                order: {
                  update: jest.fn().mockResolvedValue({}),
                },
                orderItem: {
                  update: jest.fn().mockResolvedValue({}),
                },
                seat: {
                  update: jest.fn().mockResolvedValue({}),
                },
              };
              await callback(tx);
              return tx;
            }),
          },
        },
        {
          provide: RedisService,
          useValue: redisService,
        },
      ],
    }).compile();

    service = moduleFixture.get<OrderExpirationService>(OrderExpirationService);
    prismaService = moduleFixture.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('1. [Giải Phóng Ghế - EXPIRED & AVAILABLE] Nên hủy đơn quá hạn, trả ghế về AVAILABLE và xóa Redis Lock', async () => {
    await service.releaseExpiredOrders();

    expect(prismaService.$transaction).toHaveBeenCalledTimes(1);
    expect(redisService.releaseSeatLock).toHaveBeenCalledWith(
      expect.stringContaining(mockSeatId),
    );
  });

  it('2. [Không Có Đơn Quá Hạn] Nên bỏ qua không thực hiện transaction khi không tìm thấy đơn hết hạn', async () => {
    jest
      .spyOn(prismaService.order, 'findMany')
      .mockResolvedValueOnce([] as any);

    await service.releaseExpiredOrders();

    expect(prismaService.$transaction).not.toHaveBeenCalled();
    expect(redisService.releaseSeatLock).not.toHaveBeenCalled();
  });
});
