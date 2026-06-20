// Centralized Redis key patterns for the entire gateway
// See implementation_plan.md → Redis Key Schema

export const REDIS_CLIENT = 'REDIS_CLIENT';

export const REDIS_KEYS = {
  // Rate Limiting (Token Bucket)
  RATE_LIMIT_IP: (ip: string) => `rate_limit:ip:${ip}`,
  RATE_LIMIT_AUTH: (ip: string, emailHash: string) => `rate_limit:auth:${ip}:${emailHash}`,
  RATE_LIMIT_ORDER: (userId: string, concertId: string) => `rate_limit:order:${userId}:${concertId}`,
  RATE_LIMIT_PAYMENT: (userId: string, orderId: string) => `rate_limit:payment:${userId}:${orderId}`,

  // IP & Account Blacklists
  BLACKLIST_IP: (ip: string) => `blacklist:ip:${ip}`,
  SUSPECT_SPAM: (userId: string, eventId: string) => `suspect:spam:${userId}:${eventId}`,
  SUSPECT_INTRUDER: (userId: string) => `suspect:intruder:${userId}`,
  INTRUSION_COUNTER: (userId: string) => `intrusion_counter:${userId}`,
  LOGIN_FAIL_COUNTER: (ip: string) => `login_fail:${ip}`,
  ACCOUNT_LOCKOUT: (emailHash: string) => `account_lockout:${emailHash}`,
  ACCOUNT_FAIL_COUNTER: (emailHash: string) => `account_fail:${emailHash}`,

  // Token Blacklist (after logout)
  BLACKLIST_JWT: (tokenSignature: string) => `blacklist:jwt:${tokenSignature}`,

  // Idempotency Keys
  IDEMPOTENCY: (key: string) => `idempotency:${key}`,

  // MFA temp session (Admin)
  MFA_TICKET: (ticket: string) => `mfa_ticket:${ticket}`,

  // Concert/Layout Cache
  CACHE_CONCERT_LIST: () => 'cache:concert_list',
  CACHE_CONCERT: (id: string) => `cache:concert:${id}`,
  CACHE_LAYOUT: (concertId: string) => `cache:layout:${concertId}`,
  CACHE_ARTIST: (concertId: string) => `cache:artist:${concertId}`,

  // Seat Temporary Lock
  SEAT_LOCK: (seatId: string) => `seat_lock:${seatId}`,
  ORDER_LOCK: (orderId: string) => `order_lock:${orderId}`,
} as const;

// TTL constants (seconds)
export const REDIS_TTL = {
  BLACKLIST_IP: 900,         // 15 minutes
  SUSPECT_SPAM: 600,         // 10 minutes
  SUSPECT_INTRUDER: 1800,   // 30 minutes
  LOGIN_FAIL_COUNTER: 60,    // 1 minute window
  ACCOUNT_LOCKOUT: 900,      // 15 minutes
  ACCOUNT_FAIL_WINDOW: 300,  // 5 minute window for counting
  IDEMPOTENCY: 86400,        // 24 hours
  MFA_TICKET: 300,           // 5 minutes
  CACHE_CONCERT_LIST_BASE: 300,   // 5 minutes base
  CACHE_CONCERT_BASE: 60,         // 1 minute base
  CACHE_LAYOUT: 10,               // 10 seconds
  CACHE_ARTIST_BASE: 1800,        // 30 minutes base
  SEAT_LOCK: 300,            // 5 minutes
  ORDER_LOCK: 900,           // 15 minutes (circuit breaker mode)
  RATE_LIMIT_WINDOW: 60,     // 1 minute
} as const;
