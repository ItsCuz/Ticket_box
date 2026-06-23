import { Injectable, Inject } from '@nestjs/common';
import { Redis } from 'ioredis';
import { REDIS_CLIENT, REDIS_TTL } from './redis-keys.constants';

@Injectable()
export class RedisService {
  // Lua script for Token Bucket (atomic check-and-decrement)
  private readonly tokenBucketScript = `
    local key = KEYS[1]
    local capacity = tonumber(ARGV[1])
    local refill_rate = tonumber(ARGV[2])
    local now = tonumber(ARGV[3])
    local cost = tonumber(ARGV[4])

    local data = redis.call('HMGET', key, 'tokens', 'last_refill')
    local tokens = tonumber(data[1]) or capacity
    local last_refill = tonumber(data[2]) or now

    -- Refill tokens based on elapsed time
    local elapsed = now - last_refill
    tokens = math.min(capacity, tokens + elapsed * refill_rate)

    if tokens < cost then
      -- Update state even on reject
      redis.call('HMSET', key, 'tokens', tokens, 'last_refill', now)
      redis.call('EXPIRE', key, 3600)
      return 0
    end

    tokens = tokens - cost
    redis.call('HMSET', key, 'tokens', tokens, 'last_refill', now)
    redis.call('EXPIRE', key, 3600)
    return 1
  `;

  // Lua script for atomic seat lock (check-and-set)
  private readonly seatLockScript = `
    local key = KEYS[1]
    local user_id = ARGV[1]
    local ttl = tonumber(ARGV[2])

    local existing = redis.call('GET', key)
    if existing then
      return existing
    end

    redis.call('SET', key, user_id, 'EX', ttl)
    return 'OK'
  `;

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  // ── Token Bucket ────────────────────────────────────────
  async checkTokenBucket(
    key: string,
    capacity: number,
    refillRatePerSecond: number,
    cost = 1,
  ): Promise<boolean> {
    const now = Date.now() / 1000; // seconds
    const result = await this.redis.eval(
      this.tokenBucketScript,
      1,
      key,
      capacity.toString(),
      refillRatePerSecond.toString(),
      now.toString(),
      cost.toString(),
    );
    return result === 1;
  }

  // ── IP Blacklist ────────────────────────────────────────
  async isIpBlacklisted(key: string): Promise<boolean> {
    return (await this.redis.exists(key)) > 0;
  }

  async blacklistIp(key: string, ttl = REDIS_TTL.BLACKLIST_IP): Promise<void> {
    await this.redis.set(key, '1', 'EX', ttl);
  }

  async incrementLoginFail(key: string): Promise<number> {
    const count = await this.redis.incr(key);
    if (count === 1) {
      await this.redis.expire(key, REDIS_TTL.LOGIN_FAIL_COUNTER);
    }
    return count;
  }

  async resetLoginFail(key: string): Promise<void> {
    await this.redis.del(key);
  }

  // ── Token Blacklist (JWT logout) ────────────────────────
  async blacklistJwt(key: string, ttl: number): Promise<void> {
    await this.redis.set(key, '1', 'EX', ttl);
  }

  async isJwtBlacklisted(key: string): Promise<boolean> {
    return (await this.redis.exists(key)) > 0;
  }

  // ── Idempotency ─────────────────────────────────────────
  async setIdempotencyProcessing(
    key: string,
    fingerprint: string,
  ): Promise<boolean> {
    const value = JSON.stringify({
      status: 'Processing',
      fingerprint,
      response_body: null,
    });
    const result = await this.redis.set(
      key,
      value,
      'EX',
      REDIS_TTL.IDEMPOTENCY,
      'NX',
    );
    return result === 'OK';
  }

  async getIdempotency(key: string): Promise<{
    status: string;
    fingerprint: string;
    response_body: unknown;
  } | null> {
    const raw = await this.redis.get(key);
    if (!raw) return null;
    return JSON.parse(raw);
  }

  async updateIdempotency(
    key: string,
    status: 'Success' | 'Failed',
    responseBody: unknown,
    fingerprint: string,
  ): Promise<void> {
    const value = JSON.stringify({
      status,
      fingerprint,
      response_body: responseBody,
    });
    await this.redis.set(key, value, 'EX', REDIS_TTL.IDEMPOTENCY);
  }

  // ── MFA Ticket ───────────────────────────────────────────
  async setMfaTicket(ticketId: string, userId: string): Promise<void> {
    await this.redis.set(
      `mfa_ticket:${ticketId}`,
      userId,
      'EX',
      REDIS_TTL.MFA_TICKET,
    );
  }

  async getMfaTicket(ticketId: string): Promise<string | null> {
    return this.redis.get(`mfa_ticket:${ticketId}`);
  }

  async deleteMfaTicket(ticketId: string): Promise<void> {
    await this.redis.del(`mfa_ticket:${ticketId}`);
  }

  // ── Temp MFA Secret ───────────────────────────────────────
  async setTempMfaSecret(ticketId: string, secret: string): Promise<void> {
    await this.redis.set(
      `mfa_temp_secret:${ticketId}`,
      secret,
      'EX',
      REDIS_TTL.MFA_TICKET,
    );
  }

  async getTempMfaSecret(ticketId: string): Promise<string | null> {
    return this.redis.get(`mfa_temp_secret:${ticketId}`);
  }

  async deleteTempMfaSecret(ticketId: string): Promise<void> {
    await this.redis.del(`mfa_temp_secret:${ticketId}`);
  }

  // ── Suspect Tracking ────────────────────────────────────
  async markSuspectSpam(key: string): Promise<void> {
    await this.redis.set(key, '1', 'EX', REDIS_TTL.SUSPECT_SPAM);
  }

  async isSuspectSpam(key: string): Promise<boolean> {
    return (await this.redis.exists(key)) > 0;
  }

  async incrementIntrusionCounter(key: string): Promise<number> {
    const count = await this.redis.incr(key);
    if (count === 1) {
      await this.redis.expire(key, 10); // 10 second window
    }
    return count;
  }

  async markIntruder(key: string): Promise<void> {
    await this.redis.set(key, '1', 'EX', REDIS_TTL.SUSPECT_INTRUDER);
  }

  async isIntruder(key: string): Promise<boolean> {
    return (await this.redis.exists(key)) > 0;
  }

  // ── Seat Lock ────────────────────────────────────────────
  async lockSeat(
    key: string,
    userId: string,
    ttl = REDIS_TTL.SEAT_LOCK,
  ): Promise<string> {
    const result = await this.redis.eval(
      this.seatLockScript,
      1,
      key,
      userId,
      ttl.toString(),
    );
    return result as string;
  }

  async releaseSeatLock(key: string): Promise<void> {
    await this.redis.del(key);
  }

  // ── Cache ────────────────────────────────────────────────
  async cacheGet(key: string): Promise<string | null> {
    return this.redis.get(key);
  }

  async cacheSet(
    key: string,
    value: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.redis.set(key, value, 'EX', ttlSeconds);
  }

  async cacheInvalidate(key: string): Promise<void> {
    await this.redis.del(key);
  }

  // ── Generic ─────────────────────────────────────────────
  async get(key: string): Promise<string | null> {
    return this.redis.get(key);
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (ttl) {
      await this.redis.set(key, value, 'EX', ttl);
    } else {
      await this.redis.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.redis.exists(key)) > 0;
  }

  async ttl(key: string): Promise<number> {
    return this.redis.ttl(key);
  }

  async hset(key: string, field: string, value: string): Promise<void> {
    await this.redis.hset(key, field, value);
  }

  async hget(key: string, field: string): Promise<string | null> {
    return this.redis.hget(key, field);
  }

  async cacheSetWithJitter(
    key: string,
    value: string,
    baseTTLSeconds: number,
  ): Promise<void> {
    // Random jitter between 10 and 30 seconds
    const jitter = Math.floor(Math.random() * 21) + 10;
    const actualTTL = baseTTLSeconds + jitter;
    await this.redis.set(key, value, 'EX', actualTTL);
  }

  // ── Cache Defense: Null Marker (prevents cache penetration) ──
  /**
   * Stores a sentinel `__NULL__` marker to indicate the underlying data
   * does not exist. This prevents repeated DB lookups for non-existent
   * resources (cache penetration).
   */
  async cacheSetNull(key: string, ttlSeconds = 30): Promise<void> {
    await this.redis.set(key, '__NULL__', 'EX', ttlSeconds);
  }

  /**
   * Checks whether a cache key holds the `__NULL__` sentinel marker.
   * Returns true if the key exists and its value equals `'__NULL__'`.
   */
  async isCachedNull(key: string): Promise<boolean> {
    const value = await this.redis.get(key);
    return value === '__NULL__';
  }

  // ── Cache Defense: Mutex Lock (prevents cache breakdown) ──
  /**
   * Attempts to acquire a distributed mutex lock for the given cache key.
   * Uses `SET NX PX` for atomic lock acquisition with millisecond expiry.
   * Returns true if the lock was successfully acquired, false otherwise.
   */
  async acquireCacheLock(key: string, ttlMs = 5000): Promise<boolean> {
    const result = await this.redis.set(`${key}:lock`, '1', 'PX', ttlMs, 'NX');
    return result === 'OK';
  }

  /**
   * Releases a previously acquired cache mutex lock by deleting the lock key.
   */
  async releaseCacheLock(key: string): Promise<void> {
    await this.redis.del(`${key}:lock`);
  }

  // ── Seat Layout Hash Operations ─────────────────────────
  /**
   * Updates a single seat's status within the concert seat layout hash.
   * Uses HSET for atomic field-level updates and refreshes the hash TTL
   * to keep the layout hot during active booking periods.
   */
  async updateSeatStatus(
    concertId: string,
    seatCode: string,
    status: string,
  ): Promise<void> {
    const hashKey = `seat_layout:${concertId}`;
    await this.redis.hset(hashKey, seatCode, status);
    await this.redis.expire(hashKey, REDIS_TTL.CACHE_LAYOUT);
  }

  /**
   * Retrieves the entire seat layout for a concert as a key-value map
   * of seat codes to their statuses. Returns an empty object if the
   * layout has not been cached or has expired.
   */
  async getSeatLayout(concertId: string): Promise<Record<string, string>> {
    const hashKey = `seat_layout:${concertId}`;
    const result = await this.redis.hgetall(hashKey);
    return result || {};
  }
}
