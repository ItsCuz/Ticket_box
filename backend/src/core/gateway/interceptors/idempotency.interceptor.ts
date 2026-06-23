import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { createHash } from 'crypto';
import { Request } from 'express';
import { RedisService } from '../../redis/redis.service';
import { REDIS_KEYS } from '../../redis/redis-keys.constants';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly redisService: RedisService) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest<Request>();
    const method = request.method;

    // Only apply to POST /orders and POST /payments/initiate
    const isOrderOrPayment =
      method === 'POST' &&
      (request.path.match(/\/orders$/) ||
        request.path.match(/\/payments\/initiate$/));

    if (!isOrderOrPayment) {
      return next.handle();
    }

    const idempotencyKey = request.headers['idempotency-key'] as string;
    console.log('[IdempotencyInterceptor] Headers received:', request.headers);

    if (!idempotencyKey) {
      throw new HttpException(
        {
          code: 'IDEMPOTENCY_KEY_REQUIRED',
          message: 'Idempotency-Key header is required for this endpoint.',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validate UUID v4 format
    const uuidV4Regex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidV4Regex.test(idempotencyKey)) {
      throw new HttpException(
        {
          code: 'IDEMPOTENCY_KEY_INVALID_FORMAT',
          message: 'Idempotency-Key must be a valid UUID v4.',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    const redisKey = REDIS_KEYS.IDEMPOTENCY(idempotencyKey);
    const payloadFingerprint = createHash('sha256')
      .update(JSON.stringify(request.body))
      .digest('hex');

    // Try to acquire the idempotency lock (atomic SET NX)
    const acquired = await this.redisService.setIdempotencyProcessing(
      redisKey,
      payloadFingerprint,
    );

    if (!acquired) {
      // Key exists — check current state
      const existing = await this.redisService.getIdempotency(redisKey);

      if (!existing) {
        // Race condition: key just expired, let it through
        return next.handle();
      }

      // Validate fingerprint consistency (prevent replay attack)
      if (existing.fingerprint !== payloadFingerprint) {
        throw new HttpException(
          {
            code: 'IDEMPOTENCY_CONFLICT',
            message:
              'Idempotency-Key reused with different payload. This may indicate a replay attack.',
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      if (existing.status === 'Processing') {
        throw new HttpException(
          {
            code: 'IDEMPOTENCY_PROCESSING',
            status: 'Processing',
            message: 'Request is already being processed. Please wait.',
          },
          HttpStatus.CONFLICT,
        );
      }

      if (existing.status === 'Success' && existing.response_body) {
        // Return cached successful response
        return of(existing.response_body);
      }

      if (existing.status === 'Failed') {
        // Allow retry for failed requests
        await this.redisService.setIdempotencyProcessing(
          redisKey,
          payloadFingerprint,
        );
      }
    }

    // Process the request and update idempotency state after completion
    return next.handle().pipe(
      tap({
        next: async (responseBody) => {
          await this.redisService.updateIdempotency(
            redisKey,
            'Success',
            responseBody,
            payloadFingerprint,
          );
        },
        error: async () => {
          await this.redisService.updateIdempotency(
            redisKey,
            'Failed',
            null,
            payloadFingerprint,
          );
        },
      }),
    );
  }
}
