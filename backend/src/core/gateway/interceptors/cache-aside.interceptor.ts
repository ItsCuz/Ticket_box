/**
 * Cache-Aside Interceptor
 *
 * Implements the Cache-Aside (Lazy Loading) pattern with three cache
 * defense mechanisms built in:
 *
 * 1. **Cache Stampede Prevention** — TTL jitter via `cacheSetWithJitter()`
 *    ensures keys don't all expire at the same instant.
 *
 * 2. **Cache Penetration Prevention** — Null marker (`__NULL__`) is stored
 *    when the DB returns null/undefined, preventing repeated DB queries
 *    for non-existent resources.
 *
 * 3. **Cache Breakdown Prevention** — Mutex lock via `acquireCacheLock()`
 *    ensures only one request rebuilds the cache on a miss; concurrent
 *    requests either wait briefly and retry the cache, or fall through
 *    to the handler as a last resort.
 *
 * Usage:
 * ```ts
 * @Get(':id')
 * @UseInterceptors(CacheAsideInterceptor)
 * @CacheAside({ keyPattern: 'cache:concert:{id}', baseTTL: 60 })
 * getConcert(@Param('id') id: string) { ... }
 * ```
 */
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';
import { RedisService } from '../../redis/redis.service';

// ── Metadata key for the @CacheAside() decorator ──────────
export const CACHE_ASIDE_KEY = 'cache_aside';

/** Configuration passed to the @CacheAside() decorator. */
export interface CacheAsideOptions {
  /** Key pattern with `{param}` placeholders, e.g. `'cache:concert:{id}'` */
  keyPattern: string;
  /** Base TTL in seconds (jitter will be added automatically) */
  baseTTL: number;
}

/**
 * Decorator that marks a controller method for cache-aside handling.
 * Must be used together with `@UseInterceptors(CacheAsideInterceptor)`.
 */
export const CacheAside = (options: CacheAsideOptions) =>
  SetMetadata(CACHE_ASIDE_KEY, options);

@Injectable()
export class CacheAsideInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly redisService: RedisService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    // Retrieve decorator metadata; skip if not decorated with @CacheAside()
    const options = this.reflector.get<CacheAsideOptions>(
      CACHE_ASIDE_KEY,
      context.getHandler(),
    );

    if (!options) return next.handle();

    const request = context.switchToHttp().getRequest<Request>();

    // Build the concrete cache key by replacing {param} placeholders
    const cacheKey = this.buildCacheKey(
      options.keyPattern,
      request.params as Record<string, string>,
    );

    // ── Step 1: Check cache ───────────────────────────────
    const cached = await this.redisService.cacheGet(cacheKey);
    if (cached) {
      // Return null for penetration-defense markers
      if (cached === '__NULL__') {
        return of(null);
      }
      return of(JSON.parse(cached));
    }

    // ── Step 2: Cache miss — acquire mutex lock ───────────
    const lockAcquired = await this.redisService.acquireCacheLock(cacheKey);

    if (!lockAcquired) {
      // Another request is rebuilding the cache — wait briefly and retry
      await this.sleep(50);
      const retryCache = await this.redisService.cacheGet(cacheKey);
      if (retryCache && retryCache !== '__NULL__') {
        return of(JSON.parse(retryCache));
      }
      // Still no cache available — fall through to the handler so the
      // request isn't stuck; the result won't be cached (no lock held).
    }

    // ── Step 3: Execute handler, then cache the result ────
    return next.handle().pipe(
      tap(async (data) => {
        try {
          if (data === null || data === undefined) {
            // Store null marker to prevent cache penetration
            await this.redisService.cacheSetNull(cacheKey);
          } else {
            // Cache with jitter to prevent stampede
            await this.redisService.cacheSetWithJitter(
              cacheKey,
              JSON.stringify(data),
              options.baseTTL,
            );
          }
        } finally {
          // Always release the lock if we acquired it
          if (lockAcquired) {
            await this.redisService.releaseCacheLock(cacheKey);
          }
        }
      }),
    );
  }

  /**
   * Replaces `{param}` placeholders in the key pattern with actual
   * route parameter values.
   *
   * @example
   * buildCacheKey('cache:concert:{id}', { id: '42' })
   * // → 'cache:concert:42'
   */
  private buildCacheKey(
    pattern: string,
    params: Record<string, string>,
  ): string {
    return pattern.replace(/\{(\w+)\}/g, (_, key) => params[key] || 'unknown');
  }

  /**
   * Simple promise-based delay utility.
   * Used to give the cache-rebuilding request a short window to finish.
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
