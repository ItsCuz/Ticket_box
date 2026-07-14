import { Test, TestingModule } from '@nestjs/testing';
import { PaymentService } from '../payment.service';
import { PrismaService } from '../../../../core/database/prisma.service';
import { NotificationQueueService } from '../../../../core/notification/notification-queue.service';

/**
 * IM13 - Circuit Breaker & Graceful Degradation Verification Test
 *
 * Mục đích kiểm thử:
 * 1. Chứng minh thanh toán bình thường qua cổng MoMo / VNPay khi mạch đóng (CLOSED).
 * 2. Chứng minh khi cổng thanh toán lỗi liên tiếp vượt ngưỡng, Opossum tự động ngắt mạch (OPEN).
 * 3. Chứng minh Graceful Degradation: Cổng lỗi bị loại khỏi danh sách khả dụng, trả lỗi nhanh nhưng không làm sập các cổng thanh toán khác hoặc toàn bộ ứng dụng.
 */
describe('IM13 - Payment Circuit Breaker (Opossum) & Graceful Degradation Test', () => {
  let paymentService: PaymentService;
  let prismaService: PrismaService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: PrismaService,
          useValue: {
            order: {
              findUnique: jest.fn().mockResolvedValue({
                id: 'mock-order-id',
                concert_id: 'mock-concert-id',
              }),
            },
            payment: {
              create: jest.fn().mockResolvedValue({}),
            },
          },
        },
        {
          provide: NotificationQueueService,
          useValue: {
            addNotificationJob: jest.fn().mockResolvedValue(true),
          },
        },
      ],
    }).compile();

    paymentService = moduleFixture.get<PaymentService>(PaymentService);
    prismaService = moduleFixture.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('1. [Mạch Đóng - CLOSED] Nên thực hiện thanh toán bình thường và trả về URL redirect', async () => {
    const mockRedirectUrl =
      'http://localhost:3000/payment/mock?provider=MOMO&orderId=mock-order-id&amount=500000&concertId=mock-concert-id';

    jest.spyOn(paymentService as any, 'executeWithRetry').mockResolvedValueOnce({
      redirectUrl: mockRedirectUrl,
    });

    const result = await paymentService.initiatePayment(
      'mock-order-id',
      'MOMO',
      500000,
      'http://localhost:3000',
    );

    expect(result.status).toBe('REDIRECT');
    expect(result.redirectUrl).toBe(mockRedirectUrl);
    expect((paymentService as any).momoBreaker.opened).toBe(false);
  });

  it('2. [Ngắt Mạch - OPEN] Nên tự động ngắt mạch khi lỗi liên tiếp và Graceful Degradation trả về cổng thay thế', async () => {
    // Ép executeWithRetry liên tục ném lỗi để kích hoạt Opossum ngắt mạch
    jest.spyOn(paymentService as any, 'executeWithRetry').mockRejectedValue(
      new Error('Momo Gateway Internal Server Error'),
    );

    // Opossum mặc định cần tối thiểu volumeThreshold (10 requests) trong cửa sổ để đánh giá tỷ lệ lỗi > 50%
    for (let i = 0; i < 11; i++) {
      await paymentService.initiatePayment(
        `order-fail-${i}`,
        'MOMO',
        100000,
        'http://localhost:3000',
      );
    }

    // Kiểm tra cầu dao MoMo đã chuyển sang trạng thái mở (OPEN)
    expect((paymentService as any).momoBreaker.opened).toBe(true);

    // Kiểm tra danh sách cổng khả dụng đã tự động loại bỏ MOMO
    const availableGateways = paymentService.getAvailableGateways();
    expect(availableGateways).not.toContain('MOMO');
    expect(availableGateways).toContain('VNPAY');

    // Gọi thanh toán tiếp theo vào MoMo sẽ Fast-Fail lập tức (Graceful Degradation)
    const degradedResponse = await paymentService.initiatePayment(
      'order-next',
      'MOMO',
      100000,
      'http://localhost:3000',
    );

    expect(degradedResponse.status).toBe('FAILED');
    expect(degradedResponse.message).toContain('MOMO gateway is currently down');
    expect(degradedResponse.availableGateways).toEqual(['VNPAY']);
  });

  it('3. [Độc Lập Dịch Vụ] Khi cổng MoMo bị ngắt mạch, cổng VNPay vẫn hoạt động bình thường', async () => {
    // Ngắt mạch MoMo
    (paymentService as any).momoBreaker.open();
    expect((paymentService as any).momoBreaker.opened).toBe(true);

    const expectedVnpayUrl =
      'http://localhost:3000/payment/mock?provider=VNPAY&orderId=order-vnpay&amount=200000&concertId=mock-concert-id';

    jest.spyOn(paymentService as any, 'executeWithRetry').mockResolvedValueOnce({
      redirectUrl: expectedVnpayUrl,
    });

    const vnpayResult = await paymentService.initiatePayment(
      'order-vnpay',
      'VNPAY',
      200000,
      'http://localhost:3000',
    );

    expect(vnpayResult.status).toBe('REDIRECT');
    expect(vnpayResult.redirectUrl).toBe(expectedVnpayUrl);
  });
});
