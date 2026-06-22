import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { Request } from 'express';

@Injectable()
export class RecaptchaGuard implements CanActivate {
  private readonly logger = new Logger(RecaptchaGuard.name);

  constructor(private configService: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // Extract token from body or headers
    const token =
      request.body?.recaptcha_token || request.headers['x-recaptcha-token'];

    if (!token) {
      throw new HttpException(
        {
          code: 'RECAPTCHA_REQUIRED',
          message: 'reCAPTCHA token is required.',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    const secretKey = this.configService.get<string>(
      'RECAPTCHA_SECRET_KEY',
      '',
    );
    const minScore = parseFloat(
      this.configService.get('RECAPTCHA_MIN_SCORE', '0.5'),
    );
    const ip =
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      request.socket.remoteAddress ||
      'unknown';

    try {
      const response = await axios.post<{ success: boolean; score: number }>(
        'https://www.google.com/recaptcha/api/siteverify',
        null,
        {
          params: { secret: secretKey, response: token, remoteip: ip },
          timeout: 3000,
        },
      );

      if (!response.data.success || response.data.score < minScore) {
        this.logger.warn(
          `reCAPTCHA verification failed. Score: ${response.data.score}`,
        );
        throw new HttpException(
          {
            code: 'RECAPTCHA_FAILED',
            message: 'reCAPTCHA verification failed or score too low.',
          },
          HttpStatus.BAD_REQUEST,
        );
      }
      return true;
    } catch (error: any) {
      if (error instanceof HttpException) {
        throw error;
      }
      // If Google API is down or network error, log and allow through (fail-open)
      this.logger.error(`reCAPTCHA API error: ${error.message}`);
      return true;
    }
  }
}
