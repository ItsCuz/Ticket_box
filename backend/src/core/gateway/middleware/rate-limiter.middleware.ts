import {
  Injectable,
  NestMiddleware,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { createHash } from 'crypto';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../redis/redis.service';
import { REDIS_KEYS } from '../../redis/redis-keys.constants';

interface RateLimitConfig {
  capacity: number;
  refillRatePerSecond: number;
}

@Injectable()
export class RateLimiterMiddleware implements NestMiddleware {
  private readonly rateLimitConfigs: Record<string, RateLimitConfig>;

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {
    this.rateLimitConfigs = {
      'public-browse': {
        capacity: this.configService.get<number>('RATE_LIMIT_PUBLIC_BROWSE_CAPACITY', 100),
        refillRatePerSecond: this.configService.get<number>('RATE_LIMIT_PUBLIC_BROWSE_REFILL', 20),
      },
      'auth-login': {
        capacity: this.configService.get<number>('RATE_LIMIT_AUTH_LOGIN_CAPACITY', 10),
        refillRatePerSecond: this.configService.get<number>('RATE_LIMIT_AUTH_LOGIN_REFILL', 1 / 30),
      },
      order: {
        capacity: this.configService.get<number>('RATE_LIMIT_ORDER_CAPACITY', 2),
        refillRatePerSecond: this.configService.get<number>('RATE_LIMIT_ORDER_REFILL', 2),
      },
      payment: {
        capacity: this.configService.get<number>('RATE_LIMIT_PAYMENT_CAPACITY', 3),
        refillRatePerSecond: this.configService.get<number>('RATE_LIMIT_PAYMENT_REFILL', 1 / 10),
      },
      default: {
        capacity: this.configService.get<number>('RATE_LIMIT_DEFAULT_CAPACITY', 50),
        refillRatePerSecond: this.configService.get<number>('RATE_LIMIT_DEFAULT_REFILL', 10),
      },
    };
  }

  async use(req: Request, res: Response, next: NextFunction): Promise<void> {
    const ip = this.getClientIp(req);
    const path = req.path;
    const method = req.method;
    const user = (req as Request & { user?: { sub: string } }).user;

    // Bypass: staff sync and webhooks
    if (path.includes('/checkin/sync') || path.includes('/payments/webhook')) {
      return next();
    }

    // Check IP blacklist first (fast short-circuit)
    const blacklistKey = REDIS_KEYS.BLACKLIST_IP(ip);
    const isBlacklisted = await this.redisService.isIpBlacklisted(blacklistKey);
    if (isBlacklisted) {
      res.setHeader('Retry-After', '60');
      throw new HttpException(
        {
          code: 'IP_BLACKLISTED',
          message: 'Too many requests. Please try again later.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Check if account is marked as intruder
    if (user?.sub) {
      const intruderKey = REDIS_KEYS.SUSPECT_INTRUDER(user.sub);
      if (await this.redisService.isIntruder(intruderKey)) {
        res.setHeader('Retry-After', '300');
        throw new HttpException(
          {
            code: 'ACCOUNT_TEMPORARILY_LOCKED',
            message: 'Account temporarily locked. Please try again later.',
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    // Check suspect spam status for order endpoints (active blocking)
    if (path.includes('/orders') && user?.sub) {
      const concertId =
        (req.body as Record<string, string>)?.concert_id || 'unknown';
      const spamKey = REDIS_KEYS.SUSPECT_SPAM(user.sub, concertId);
      if (await this.redisService.isSuspectSpam(spamKey)) {
        res.setHeader('Retry-After', '300');
        throw new HttpException(
          {
            code: 'ACCOUNT_SUSPECTED_SPAM',
            message:
              'Your account has been temporarily restricted for this event due to suspicious activity.',
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    // Determine rate limit key and config
    const { key, config } = this.getRateLimitKeyAndConfig(req, ip, user?.sub);

    if (!config) return next();

    const allowed = await this.redisService.checkTokenBucket(
      key,
      config.capacity,
      config.refillRatePerSecond,
    );

    if (!allowed) {
      // Track anti-scalping for order endpoints
      if (path.includes('/orders') && user?.sub) {
        const concertId =
          (req.body as Record<string, string>)?.concert_id || 'unknown';
        const spamKey = REDIS_KEYS.SUSPECT_SPAM(user.sub, concertId);
        await this.redisService.markSuspectSpam(spamKey);
      }

      const retryAfterSeconds = Math.max(1, Math.ceil(1 / (config.refillRatePerSecond || 1)));
      res.setHeader('Retry-After', retryAfterSeconds.toString());

      throw new HttpException(
        {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please slow down.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    next();
  }

  private getRateLimitKeyAndConfig(
    req: Request,
    ip: string,
    userId?: string,
  ): { key: string; config: RateLimitConfig | null } {
    const path = req.path;
    const method = req.method;
    const body = req.body as Record<string, string>;

    // Auth login
    if (path.includes('/auth/login') && method === 'POST') {
      const emailHash = body?.email
        ? createHash('sha256')
            .update(body.email.toLowerCase())
            .digest('hex')
            .slice(0, 16)
        : 'unknown';
      return {
        key: REDIS_KEYS.RATE_LIMIT_AUTH(ip, emailHash),
        config: this.rateLimitConfigs['auth-login'],
      };
    }

    // Orders
    if (path.match(/\/orders$/) && method === 'POST') {
      const concertId = body?.concert_id || 'unknown';
      const key = userId
        ? REDIS_KEYS.RATE_LIMIT_ORDER(userId, concertId)
        : REDIS_KEYS.RATE_LIMIT_IP(ip);
      return { key, config: this.rateLimitConfigs['order'] };
    }

    // Payments
    if (path.match(/\/payments$/) && method === 'POST') {
      const orderId = body?.order_id || 'unknown';
      const key = userId
        ? REDIS_KEYS.RATE_LIMIT_PAYMENT(userId, orderId)
        : REDIS_KEYS.RATE_LIMIT_IP(ip);
      return { key, config: this.rateLimitConfigs['payment'] };
    }

    // Public browsing
    if (
      (path.includes('/concerts') || path.includes('/categories')) &&
      method === 'GET'
    ) {
      return {
        key: REDIS_KEYS.RATE_LIMIT_IP(ip),
        config: this.rateLimitConfigs['public-browse'],
      };
    }

    // Default rate limit for everything else
    return { 
      key: REDIS_KEYS.RATE_LIMIT_IP(ip), 
      config: this.rateLimitConfigs['default'] 
    };
  }

  private getClientIp(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1'
    );
  }
}
