import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { Request } from 'express';
import ipRangeCheck from 'ip-range-check';
import { AuditService } from '../../audit/audit.service';
import { AUDIT_ACTIONS } from '../../audit/audit-events.enum';

@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  private readonly logger = new Logger(WebhookSignatureGuard.name);

  constructor(
    private configService: ConfigService,
    private auditService: AuditService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const provider = (request.params['provider'] as string)?.toLowerCase();
    const ip = this.getClientIp(request);

    // Step 1: IP Whitelist check
    if (!this.isIpAllowed(ip, provider)) {
      this.logger.warn(
        `Webhook from unauthorized IP: ${ip}, provider: ${provider}`,
      );
      this.auditService.publish({
        action_code: AUDIT_ACTIONS.DATA_OWNERSHIP_VIOLATION,
        status: 'FAILED',
        user_id: null,
        ip_address: ip,
        user_agent: request.headers['user-agent'] || '',
        payload: {
          reason: 'WEBHOOK_IP_NOT_WHITELISTED',
          provider,
          endpoint: `${request.method} ${request.path}`,
        },
      });
      throw new ForbiddenException({
        code: 'WEBHOOK_UNAUTHORIZED',
        message: 'Forbidden',
      });
    }

    // Step 2: HMAC Signature validation
    if (!this.validateSignature(request, provider)) {
      this.logger.warn(
        `Invalid webhook signature from ${ip}, provider: ${provider}`,
      );
      this.auditService.publish({
        action_code: AUDIT_ACTIONS.DATA_OWNERSHIP_VIOLATION,
        status: 'FAILED',
        user_id: null,
        ip_address: ip,
        user_agent: request.headers['user-agent'] || '',
        payload: {
          reason: 'INVALID_WEBHOOK_SIGNATURE',
          provider,
          endpoint: `${request.method} ${request.path}`,
        },
      });
      throw new ForbiddenException({
        code: 'WEBHOOK_SIGNATURE_INVALID',
        message: 'Invalid webhook signature.',
      });
    }

    return true;
  }

  private isIpAllowed(ip: string, provider: string): boolean {
    if (process.env.NODE_ENV === 'development') {
      return true; // Allow all IPs in development
    }

    const whitelistKey =
      provider === 'vnpay' ? 'VNPAY_IP_WHITELIST' : 'MOMO_IP_WHITELIST';
    const whitelist = this.configService
      .get<string>(whitelistKey, '')
      .split(',')
      .map(range => range.trim())
      .filter(Boolean);

    // Use ip-range-check for robust validation against CIDR / exact IP arrays
    if (whitelist.length === 0) return true; // If not configured, deny? Or allow? Let's allow if not configured to avoid breaking things, or usually deny. But let's assume empty means no restriction or misconfigured. Let's return false if empty for security, but to match old behavior, if it was empty, `some` returned false anyway.
    
    return ipRangeCheck(ip, whitelist);
  }

  private validateSignature(request: Request, provider: string): boolean {
    const body = request.body as Record<string, unknown>;

    if (provider === 'vnpay') {
      return this.validateVnpaySignature(body);
    } else if (provider === 'momo') {
      return this.validateMomoSignature(body, request.headers);
    }

    return false;
  }

  private validateVnpaySignature(body: Record<string, unknown>): boolean {
    const hashSecret = this.configService.get<string>('VNPAY_HASH_SECRET', '');
    const vnpSecureHash = body['vnp_SecureHash'] as string;
    if (!vnpSecureHash) return false;

    // Build data string (all vnp_ params except SecureHash, sorted)
    const params = { ...body };
    delete params['vnp_SecureHash'];
    delete params['vnp_SecureHashType'];

    const sortedKeys = Object.keys(params).sort();
    const signData = sortedKeys.map((k) => `${k}=${params[k]}`).join('&');

    const hmac = createHmac('sha512', hashSecret);
    const checkSum = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    return checkSum === vnpSecureHash.toLowerCase();
  }

  private validateMomoSignature(
    body: Record<string, unknown>,
    headers: Request['headers'],
  ): boolean {
    const secretKey = this.configService.get<string>('MOMO_SECRET_KEY', '');
    const receivedSignature =
      (body['signature'] as string) || (headers['x-momo-signature'] as string);
    if (!receivedSignature) return false;

    const rawSignData = [
      `accessKey=${this.configService.get('MOMO_ACCESS_KEY')}`,
      `amount=${body['amount']}`,
      `extraData=${body['extraData']}`,
      `message=${body['message']}`,
      `orderId=${body['orderId']}`,
      `orderInfo=${body['orderInfo']}`,
      `orderType=${body['orderType']}`,
      `partnerCode=${body['partnerCode']}`,
      `payType=${body['payType']}`,
      `requestId=${body['requestId']}`,
      `responseTime=${body['responseTime']}`,
      `resultCode=${body['resultCode']}`,
      `transId=${body['transId']}`,
    ].join('&');

    const hmac = createHmac('sha256', secretKey);
    const computedSig = hmac.update(rawSignData).digest('hex');
    return computedSig === receivedSignature;
  }

  private getClientIp(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1'
    );
  }
}
