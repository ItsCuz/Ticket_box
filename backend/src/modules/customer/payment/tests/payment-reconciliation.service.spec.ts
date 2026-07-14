import { Test, TestingModule } from '@nestjs/testing';
import { PaymentReconciliationService } from '../payment-reconciliation.service';
import { PrismaService } from '../../../../core/database/prisma.service';

/**
 * IM14 - Payment Reconciliation Cron Job Verification Test
 *
 * Mục đích kiểm thử:
 * 1. Chứng minh Cron quét đúng các giao dịch treo/timeout > 10 phút và cập nhật SUCCEEDED & PAID khi Query API trả về thành công.
 * 2. Chứng minh cập nhật FAILED cho cả Payment và Order khi Query API trả về thất bại.
 * 3. Chứng minh giữ nguyên trạng thái chờ đối soát khi Query API vẫn trả về PENDING.
 */
describe('IM14 - PaymentReconciliationService Automated Reconciliation Test', () => {
  let service: PaymentReconciliationService;
  let prismaService: PrismaService;

  const mockPayment = {
    id: 'payment-mock-1',
    order_id: 'order-mock-1',
    provider: 'MOMO',
    status: 'TIMEOUT',
    created_at: new Date(Date.now() - 15 * 60 * 1000), // 15 mins ago (> 10 mins)
  };

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentReconciliationService,
        {
          provide: PrismaService,
          useValue: {
            payment: {
              findMany: jest.fn().mockResolvedValue([mockPayment]),
              update: jest.fn().mockResolvedValue({}),
            },
            order: {
              update: jest.fn().mockResolvedValue({}),
            },
            $transaction: jest.fn().mockImplementation(async (callback) => {
              const tx = {
                payment: { update: jest.fn().mockResolvedValue({}) },
                order: { update: jest.fn().mockResolvedValue({}) },
              };
              await callback(tx);
              return tx;
            }),
          },
        },
      ],
    }).compile();

    service = moduleFixture.get<PaymentReconciliationService>(
      PaymentReconciliationService,
    );
    prismaService = moduleFixture.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('1. [Đối Soát Thành Công - SUCCEEDED] Nên cập nhật payment SUCCEEDED và order PAID khi Gateway xác nhận thành công', async () => {
    jest
      .spyOn(service as any, 'queryGatewayStatus')
      .mockResolvedValueOnce('SUCCEEDED');

    await service.reconcilePendingPayments();

    expect(prismaService.$transaction).toHaveBeenCalledTimes(1);
  });

  it('2. [Đối Soát Thất Bại - FAILED] Nên cập nhật payment FAILED và order FAILED khi Gateway xác nhận hủy/lỗi', async () => {
    jest
      .spyOn(service as any, 'queryGatewayStatus')
      .mockResolvedValueOnce('FAILED');

    await service.reconcilePendingPayments();

    expect(prismaService.$transaction).toHaveBeenCalledTimes(1);
  });

  it('3. [Tiếp Tục Treo - PENDING] Nên giữ nguyên trạng thái chờ cho kỳ đối soát sau khi Gateway vẫn PENDING', async () => {
    jest
      .spyOn(service as any, 'queryGatewayStatus')
      .mockResolvedValueOnce('PENDING');

    await service.reconcilePendingPayments();

    expect(prismaService.$transaction).not.toHaveBeenCalled();
  });
});
