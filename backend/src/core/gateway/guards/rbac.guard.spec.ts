import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RbacGuard } from './rbac.guard';
import { AuditService } from '../../audit/audit.service';
import { RedisService } from '../../redis/redis.service';
import { PERMISSIONS } from '../../common/constants/permissions.constants';

/**
 * IM06 - RBAC Enforcement & Policy Test
 *
 * Mục đích kiểm thử:
 * 1. Chứng minh hệ thống cho phép request đi qua khi User có đủ Quyền yêu cầu (Allow).
 * 2. Chứng minh hệ thống chặn request (403 Forbidden), ghi log Audit và theo dõi Intruder khi User thiếu Quyền (Deny).
 * 3. Chứng minh hệ thống cho phép truy cập với endpoint không yêu cầu quyền.
 */
describe('IM06 - RbacGuard Enforcement Test (Test Quyền Sai/Đúng)', () => {
  let guard: RbacGuard;
  let reflector: jest.Mocked<Reflector>;
  let auditService: jest.Mocked<AuditService>;
  let redisService: jest.Mocked<RedisService>;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as any;

    auditService = {
      publish: jest.fn(),
    } as any;

    redisService = {
      incrementIntrusionCounter: jest.fn().mockResolvedValue(1),
      markIntruder: jest.fn().mockResolvedValue(undefined),
    } as any;

    guard = new RbacGuard(reflector, auditService, redisService);
  });

  const createMockContext = (user?: any): ExecutionContext =>
    ({
      getType: () => 'http',
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user,
          method: 'POST',
          path: '/api/v1/checkin/sync',
          headers: {
            'user-agent': 'Jest-Test-Agent',
          },
          socket: { remoteAddress: '127.0.0.1' },
        }),
      }),
    }) as any;

  it('1. [Quyền đúng] Nên cho phép truy cập khi User có đủ permission yêu cầu', async () => {
    reflector.getAllAndOverride.mockReturnValue([PERMISSIONS.STAFF_SYNC_DATA]);

    const context = createMockContext({
      sub: 'staff-user-id',
      permissions: [PERMISSIONS.STAFF_SYNC_DATA],
    });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('2. [Quyền sai] Nên từ chối truy cập (403 Forbidden), ghi log Audit và đếm số lần xâm nhập khi User thiếu permission', async () => {
    reflector.getAllAndOverride.mockReturnValue([PERMISSIONS.STAFF_SYNC_DATA]);

    const context = createMockContext({
      sub: 'unauthorized-customer-id',
      permissions: ['TICKET_BUY'], // Thiếu quyền STAFF_SYNC_DATA
    });

    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    expect(auditService.publish).toHaveBeenCalled();
    expect(redisService.incrementIntrusionCounter).toHaveBeenCalled();
  });

  it('3. [Không yêu cầu quyền] Nên cho phép truy cập với Endpoint không gắn @RequirePermissions', async () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    const context = createMockContext({
      sub: 'any-user-id',
      permissions: [],
    });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });
});
