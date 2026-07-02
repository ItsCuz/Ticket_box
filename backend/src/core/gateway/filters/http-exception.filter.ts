import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let code = 'INTERNAL_SERVER_ERROR';
    let errors: unknown = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const resp = exceptionResponse as Record<string, unknown>;
        message = (resp.message as string) || message;
        code = (resp.code as string) || this.statusToCode(status);
        errors = resp.errors;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      this.logger.error(
        `Unhandled error: ${exception.message}`,
        exception.stack,
      );
    }

    const errorResponse: Record<string, unknown> = {
      success: false,
      statusCode: status,
      code: code || this.statusToCode(status),
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
      requestId: request.headers['x-request-id'] || null,
    };

    if (errors) {
      errorResponse.errors = this.sanitizeErrors(errors);
    }

    if (response.headersSent) {
      this.logger.error('Unable to send error response: headers already sent.');
      return;
    }

    if (response.headersSent) {
      this.logger.warn(
        `Headers already sent for ${request.url}, skipping error response. Error was: ${message}`,
      );
      return;
    }

    response.status(status).json(errorResponse);
  }

  private sanitizeErrors(errors: unknown): unknown {
    const seen = new WeakSet<object>();

    const safeValue = (key: string, value: unknown): unknown => {
      if (value && typeof value === 'object') {
        if (seen.has(value as object)) {
          return '[Circular]';
        }
        seen.add(value as object);

        if (value instanceof Error) {
          return {
            name: value.name,
            message: value.message,
            stack: value.stack,
          };
        }
      }

      if (typeof value === 'function' || typeof value === 'symbol') {
        return undefined;
      }

      return value;
    };

    try {
      return JSON.parse(JSON.stringify(errors, safeValue));
    } catch {
      return String(errors);
    }
  }

  private statusToCode(status: number): string {
    const codes: Record<number, string> = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      422: 'UNPROCESSABLE_ENTITY',
      429: 'TOO_MANY_REQUESTS',
      500: 'INTERNAL_SERVER_ERROR',
    };
    return codes[status] || 'UNKNOWN_ERROR';
  }
}
