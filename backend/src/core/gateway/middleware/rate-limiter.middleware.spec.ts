import { HttpException, HttpStatus } from '@nestjs/common';
import { RateLimiterMiddleware } from './rate-limiter.middleware';
import { RedisService } from '../../redis/redis.service';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

/**
 * IM12 - Rate Limiting & Bot-Fairness Verification Test
 *
 * Mục đích kiểm thử:
 * 1. Chứng minh hệ thống cho phép request đi qua khi chưa vượt ngưỡng Token Bucket.
 * 2. Chứng minh hệ thống trả về HTTP 429 (TOO_MANY_REQUESTS) & HTTP Header 'Retry-After' khi vượt ngưỡng.
 * 3. Chứng minh cơ chế bảo vệ nhanh chặn IP trong Blacklist.
 */
describe('IM12 - RateLimiterMiddleware Enforcement & Retry-After Header Test', () => {
  let middleware: RateLimiterMiddleware;
  let redisService: jest.Mocked<RedisService>;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(() => {
    redisService = {
      isIpBlacklisted: jest.fn().mockResolvedValue(false),
      isIntruder: jest.fn().mockResolvedValue(false),
      isSuspectSpam: jest.fn().mockResolvedValue(false),
      checkTokenBucket: jest.fn().mockResolvedValue(true),
      markSuspectSpam: jest.fn().mockResolvedValue(undefined),
    } as any;

    configService = {
      get: jest.fn().mockImplementation((key: string, defaultValue: any) => defaultValue),
    } as any;

    middleware = new RateLimiterMiddleware(redisService, configService);
  });

  const createMockReqRes = (path = '/api/v1/concerts') => {
    const req = {
      path,
      method: 'GET',
      headers: {},
      socket: { remoteAddress: '192.168.1.100' },
      body: {},
    } as unknown as Request;

    const headers: Record<string, string> = {};
    const res = {
      setHeader: jest.fn().mockImplementation((name: string, value: string) => {
        headers[name] = value;
      }),
      _headers: headers,
    } as unknown as Response & { _headers: Record<string, string> };

    const next = jest.fn();

    return { req, res, next };
  };

  it('1. [Dưới ngưỡng] Nên cho phép request đi qua (gọi next) khi Token Bucket còn đủ token', async () => {
    redisService.checkTokenBucket.mockResolvedValueOnce(true);
    const { req, res, next } = createMockReqRes('/api/v1/concerts');

    await middleware.use(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('2. [Vượt ngưỡng] Nên gán Header Retry-After và ném HttpException 429 khi hết token trong bucket', async () => {
    redisService.checkTokenBucket.mockResolvedValueOnce(false);
    const { req, res, next } = createMockReqRes('/api/v1/concerts');

    let thrownError: HttpException | null = null;
    try {
      await middleware.use(req, res, next);
    } catch (error) {
      thrownError = error as HttpException;
    }

    expect(thrownError).toBeDefined();
    expect(thrownError?.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(res.setHeader).toHaveBeenCalledWith('Retry-After', expect.any(String));
    expect(next).not.toHaveBeenCalled();
  });

  it('3. [IP Blacklisted] Nên từ chối ngay với HTTP 429 và Header Retry-After khi IP nằm trong danh sách đen', async () => {
    redisService.isIpBlacklisted.mockResolvedValueOnce(true);
    const { req, res, next } = createMockReqRes('/api/v1/concerts');

    await expect(middleware.use(req, res, next)).rejects.toThrow(HttpException);
    expect(res.setHeader).toHaveBeenCalledWith('Retry-After', '60');
    expect(next).not.toHaveBeenCalled();
  });
});
